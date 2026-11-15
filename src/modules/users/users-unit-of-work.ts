import type { UsersRepository } from './users.repository.js';
import { UsersTransaction } from './types/users-transaction.js';

export abstract class UsersUnitOfWork {
  abstract execute<T>(work: (trx: UsersTransaction) => Promise<T>): Promise<T>;

  abstract repositoryFor(trx: UsersTransaction): UsersRepository;
}
