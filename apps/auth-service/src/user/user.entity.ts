import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum RoleEnum {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  MODERATOR = 'moderator',
  USER = 'user',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  @Column({ type: String })
  name: string;

  @Column()
  password_hash: string; // Hased password with bcrypt

  @Column({ default: RoleEnum.USER, enum: RoleEnum })
  role: RoleEnum; // Role for RBAC

  @Column({ nullable: true })
  reset_token?: string;

  @Column({ type: 'timestamp', nullable: true })
  reset_token_expires_at?: Date;
}
