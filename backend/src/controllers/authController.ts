import { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { parsed } from '../middleware/validate';
import { AuthService } from '../services/authService';
import { LoginInput, RegisterInput } from '../validation/schemas';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  register = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.register(parsed<RegisterInput>(req)));
  };

  login = async (req: Request, res: Response) => {
    res.json(await this.service.login(parsed<LoginInput>(req)));
  };

  me = async (req: Request, res: Response) => {
    res.json({ user: await this.service.getProfile(currentUser(req).id) });
  };
}
