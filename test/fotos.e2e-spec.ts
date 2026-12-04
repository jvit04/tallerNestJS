import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest'; // Elimina esta línea si tu proyecto usa Jest
import { AppModule } from '../src/app.module.js';
import { configurarApp } from '../src/app.setup.js';

describe('API Álbum de Fotos — Pruebas de Integración (e2e)', () => {
  let app: INestApplication;
  let tokenAdmin: string;
  let tokenUsuario: string;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();

    // 1. Iniciar sesión como Admin (creado por seed)
    const resAdmin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@album.com', password: 'Admin12345' });
    tokenAdmin = resAdmin.body.access_token;

    // 2. Iniciar sesión como Usuario normal (Ana, creada por seed)
    const resUser = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'ana@uees.edu.ec', password: 'Secreta123' });
    tokenUsuario = resUser.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  // --- BLOQUE 1: AUTENTICACIÓN Y REGISTRO ---
  describe('Autenticación (/api/auth)', () => {
    it('POST /api/auth/registro con correo duplicado → 409 Conflict', () =>
      request(app.getHttpServer())
        .post('/api/auth/registro')
        .send({
          nombre: 'Ana Duplicada',
          email: 'ana@uees.edu.ec',
          password: 'Secreta123',
        })
        .expect(409));

    it('POST /api/auth/login con credenciales inválidas → 401 Unauthorized', () =>
      request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'ana@uees.edu.ec', password: 'ClaveIncorrecta' })
        .expect(401));

    it('GET /api/auth/perfil con token válido → 200 OK', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/auth/perfil')
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .expect(200);

      expect(res.body.email).toBe('ana@uees.edu.ec');
    });
  });

  // --- BLOQUE 2: CONSULTAS PÚBLICAS Y VALIDACIONES ---
  describe('Consultas y Validación (/api/fotos)', () => {
    it('GET /api/fotos → 200 OK con estructura paginada', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/fotos?page=1&limit=5')
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(res.body).toHaveProperty('total');
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/fotos/999999 → 404 Not Found', () =>
      request(app.getHttpServer()).get('/api/fotos/999999').expect(404));

    it('POST /api/fotos sin token → 401 Unauthorized', () =>
      request(app.getHttpServer()).post('/api/fotos').send({}).expect(401));

    it('POST /api/fotos con datos inválidos (DTO) → 400 Bad Request', () =>
      request(app.getHttpServer())
        .post('/api/fotos')
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .send({ titulo: '', calificacion: 10, ruta: 'no-es-una-url' })
        .expect(400));
  });

  // --- BLOQUE 3: FLUJO CRUD, AUTORÍA Y ROLES (RBAC) ---
  describe('Permisos por Rol y Ciclo de Vida de Foto', () => {
    let fotoCreadaId: number;

    it('POST /api/fotos como usuario autenticado → 201 Created', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/fotos')
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .send({
          titulo: 'Foto de prueba e2e',
          ruta: 'https://picsum.photos/id/50/600/400',
          calificacion: 4.5,
          etiquetas: ['e2e', 'testing'],
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      fotoCreadaId = res.body.id;
    });

    it('PATCH /api/fotos/:id como su autor → 200 OK', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/fotos/${fotoCreadaId}`)
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .send({ calificacion: 5 })
        .expect(200);

      expect(Number(res.body.calificacion)).toBe(5);
    });

    it('DELETE /api/fotos/:id como usuario normal (sin rol admin) → 403 Forbidden', () =>
      request(app.getHttpServer())
        .delete(`/api/fotos/${fotoCreadaId}`)
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .expect(403));

    it('DELETE /api/fotos/:id como admin → 204 No Content', () =>
      request(app.getHttpServer())
        .delete(`/api/fotos/${fotoCreadaId}`)
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .expect(204));
  });

  // --- BLOQUE 4: ÁLBUMES ---
  describe('Álbumes (/api/albumes)', () => {
    it('GET /api/albumes → 200 OK', async () => {
  const res = await request(app.getHttpServer())
    .get('/api/albumes')
    .set('Authorization', `Bearer ${tokenUsuario}`)
    .expect(200);

  expect(Array.isArray(res.body)).toBe(true);
});
  });
});