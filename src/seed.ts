import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module.js';
import { Foto } from './fotos/entities/foto.entity.js';
import { Album } from './albumes/entities/album.entity.js';
import { Etiqueta } from './fotos/entities/etiqueta.entity.js';
import { Rol, Usuario } from './usuarios/entities/usuarios.entity.js';

const app = await NestFactory.createApplicationContext(AppModule);
const ds = app.get(DataSource);

await ds.query(
  'TRUNCATE fotos_etiquetas, fotos, etiquetas, albumes, usuarios RESTART IDENTITY CASCADE',
);

const usuarioRepo = ds.getRepository(Usuario);
const admin = await usuarioRepo.save({
  nombre: 'Administrador',
  email: 'admin@album.com',
  password: await bcrypt.hash('Admin12345', 10),
  rol: Rol.ADMIN,
});

await usuarioRepo.save({
  nombre: 'Ana',
  email: 'ana@uees.edu.ec',
  password: await bcrypt.hash('Secreta123', 10),
  rol: Rol.USUARIO,
});

const albumes = await ds.getRepository(Album).save(
  ['Viajes', 'Guayaquil', 'Naturaleza'].map((nombre) => ({ nombre })),
);
const etiquetas = await ds.getRepository(Etiqueta).save(
  ['playa', 'ciudad', 'noche', 'cielo', 'montaña', 'rio'].map((texto) => ({
    texto,
  })),
);
const azar = <T>(lista: T[]) => lista[Math.floor(Math.random() * lista.length)];

for (let i = 1; i <= 20; i++) {
  await ds.getRepository(Foto).save({
    titulo: `Foto ${i}`,
    calificacion: Math.round(Math.random() * 50) / 10,
    ruta: `https://picsum.photos/id/${i * 10}/600/400`,
    autor: admin,
    album: azar(albumes),
    etiquetas: [...new Set([azar(etiquetas), azar(etiquetas)])],
  });
}

console.log('Seed completado: admin@album.com / Admin12345 y ana@uees.edu.ec / Secreta123');
await app.close();