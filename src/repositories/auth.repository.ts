import { Context } from 'hono';
import { injectable } from 'tsyringe';

@injectable()
export class AuthRepository {
	async findByCredentials(c: Context<{ Bindings: Env }>, username: string, password: string) {
		const result = await c.env.DB.prepare('SELECT * FROM users WHERE username = ? AND password = ?').bind(username, password).first();
		return result;
	}
}
