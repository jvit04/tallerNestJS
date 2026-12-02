import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service.js';

// Marca la clase como un servicio inyectable dentro del módulo de autenticación
@Injectable()
export class AuthService {
  // Inyecta el servicio de usuarios (para consultar/crear en BD) y el servicio de JWT (para firmar tokens)
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly jwtService: JwtService,
  ) {}

  // Registra un nuevo usuario encriptando su contraseña antes de guardarlo
  async registro({ nombre, email, password }: RegistroDto) {
    // Genera un hash seguro de la contraseña con un factor de coste (salt rounds) de 10
    const hash = await bcrypt.hash(password, 10);
    // Delega la creación al servicio de usuarios pasando el hash en lugar de la contraseña en texto plano
    return this.usuariosService.create({ nombre, email, password: hash });
  }

  // Valida las credenciales del usuario y genera un token JWT de acceso
  async login({ email, password }: LoginDto) {
    // Busca al usuario por correo trayendo explícitamente su contraseña hasheada
    const usuario = await this.usuariosService.findByEmailConPassword(email);
    
    // Verifica que el usuario exista y que la contraseña ingresada coincida con el hash guardado
    const valido = usuario && (await bcrypt.compare(password, usuario.password));
    
    // Lanza un error genérico (HTTP 401) si falla el correo o la clave, sin revelar cuál fue
    if (!valido) throw new UnauthorizedException('Credenciales incorrectas');

    // Construye los datos (claims) que viajarán dentro del token ('sub' es el estándar JWT para el ID)
    const payload = { sub: usuario.id, email: usuario.email, rol: usuario.rol };
    
    // Firma y devuelve el token de acceso de forma asíncrona
    return { access_token: await this.jwtService.signAsync(payload) };
  }
}
```[cite: 2]
