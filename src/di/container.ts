import 'reflect-metadata';
import { container } from 'tsyringe';
import { AuthRepository } from '../repositories/auth.repository';
import { AuthService } from '../services/auth.service';
import { AuthController } from '../controllers/auth.controller';
import { PortfolioRepository } from '../repositories/portfolio.repository';
import { PortfolioService } from '../services/portfolio.service';
import { PortfolioController } from '../controllers/portfolio.controller';

export function configureContainer() {
	container.registerSingleton(AuthRepository);
	container.registerSingleton(AuthService);
	container.registerSingleton(AuthController);
	container.registerSingleton(PortfolioRepository);
	container.registerSingleton(PortfolioService);
	container.registerSingleton(PortfolioController);
}
