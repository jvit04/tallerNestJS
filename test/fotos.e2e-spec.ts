import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest'; // Si tu proyecto usa Jest en lugar de Vitest, quita esta línea
import { AppModule } from '../src/app.module.js';
import { configurarApp } from '../src/app.setup.js';

describe('API de fotos (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();

    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@album.com', password: 'Admin12345' });

    token = res.body.access_token;
  });

  afterAll(() => app.close());

  it('GET /api/fotos → 200 con paginación', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/fotos')
      .expect(200);

    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('total');
  });

  it('GET /api/fotos/999999 → 404', () =>
    request(app.getHttpServer()).get('/api/fotos/999999').expect(404));

  it('POST /api/fotos sin token → 401', () =>
    request(app.getHttpServer()).post('/api/fotos').send({}).expect(401));

  it('POST /api/fotos con datos inválidos → 400', () =>
    request(app.getHttpServer())
      .post('/api/fotos')
      .set('Authorization', `Bearer ${token}`)
      .send({ titulo: '', calificacion: 9, ruta: 'no-es-url' })
      .expect(400));

  it('POST y DELETE /api/fotos con admin → 201 y 204', async () => {
    const creada = await request(app.getHttpServer())
      .post('/api/fotos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        titulo: 'Foto e2e',
        ruta: 'https://ejemplo.com/e2e.jpg',
        calificacion: 4.5,
        etiquetas: ['test'],
      })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/api/fotos/${creada.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
  });
});