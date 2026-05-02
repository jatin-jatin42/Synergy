/// <reference types="jest" />
// src/tests/auth.test.ts
import request from 'supertest';
import app from '../app';
import User from '../models/User.model';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

// Mock passport
jest.mock('passport-google-oauth20', () => ({
  Strategy: class {
    name = 'google';
    constructor(_options: any, _verify: any) {}
    authenticate() {}
  },
}));

// Mock the User model
jest.mock('../models/User.model');

describe('Auth Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'ADMIN',
        save: jest.fn().mockResolvedValue(true),
      };

      (User.countDocuments as jest.Mock).mockResolvedValue(0);
      (User.findOne as jest.Mock).mockResolvedValue(null);
      (User.prototype.save as jest.Mock) = jest.fn().mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('msg', 'Registered');
    });

    it('should return 400 if user already exists', async () => {
      (User.countDocuments as jest.Mock).mockResolvedValue(1);
      (User.findOne as jest.Mock).mockResolvedValue({ email: 'john@example.com' });

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('msg', 'User already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user with valid credentials', async () => {
      const mockUser = {
        _id: 'user123',
        name: 'John Doe',
        email: 'john@example.com',
        password: '$2b$10$hashedpassword',
        role: 'EMPLOYEE',
        active: true,
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);
      
      // Mock bcrypt compare
      const bcrypt = require('bcrypt');
      bcrypt.compare = jest.fn().mockResolvedValue(true);

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user).toHaveProperty('name', 'John Doe');
    });

    it('should return 400 for invalid credentials', async () => {
      (User.findOne as jest.Mock).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'invalid@example.com',
          password: 'wrongpassword',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('msg', 'Invalid credentials');
    });

    it('should return 403 for deactivated account', async () => {
      const mockUser = {
        _id: 'user123',
        email: 'john@example.com',
        password: '$2b$10$hashedpassword',
        active: false,
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'password123',
        });

      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty('msg', 'Account deactivated');
    });
  });
});
