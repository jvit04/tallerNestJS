import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { Rol } from '../usuarios/entities/usuarios.entity.js';

export const IS_PUBLIC = 'isPublic';
export const ROLES = 'roles';

export const Public = () => SetMetadata(IS_PUBLIC, true);

export const Roles = (...roles: Rol[]) => SetMetadata(ROLES, roles);

export interface UsuarioPayload {
  sub: number;
  email: string;
  rol: Rol;
}

export const UsuarioActual = createParamDecorator(
  (data: keyof UsuarioPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const usuario: UsuarioPayload = request.usuario;

    return data ? usuario?.[data] : usuario;
  },
);