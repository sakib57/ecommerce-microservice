import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserService } from '../user/user.service';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { RoleEnum, User } from '../user/user.entity';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    // Check duplicate user
    console.log('DTO: ', registerDto);
    const existingUser = await this.userService.findOneByEmail(
      registerDto.email,
    );
    if (existingUser) {
      throw new ConflictException('User with this email already exists.');
    }

    // Password hash
    const salt = 10;
    const password_hash = await bcrypt.hash(registerDto.password, salt);

    // New user creation
    let newUser = new User();
    newUser.email = registerDto.email;
    newUser.password_hash = password_hash;
    newUser.role = RoleEnum.USER;
    newUser.name = registerDto.name;

    //     Save to database
    newUser = await this.userService.save(newUser);

    // Do login and generate token
    const { accessToken, refreshToken } = await this.getTokens(newUser);

    return {
      message: 'Ragistration Successfull!',
      user: { id: newUser.id, email: newUser.email, role: newUser.role },
      accessToken,
      refreshToken,
    };
  }

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.userService.findOneByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    // Check hashed password
    const isMatch = await bcrypt.compare(pass, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    // If valid, then return user
    return user;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);
    const { accessToken, refreshToken } = await this.getTokens(user);

    return {
      message: 'Login Successfull!',
      user: { id: user.id, email: user.email, role: user.role },
      accessToken,
      refreshToken,
    };
  }

  async getTokens(user: any) {
    const accessToken = this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      { expiresIn: '15m' },
    );
    const refreshToken = this.jwtService.sign(
      { sub: user.id, email: user.email },
      { expiresIn: '7d', secret: process.env.JWT_REFRESH_SECRET },
    );
    return { accessToken, refreshToken };
  }

  async logout(userId: number) {
    console.log('User ID', userId);
  }
}
