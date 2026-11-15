import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../../database/database.module.js';
import { Kysely } from 'kysely';
import { UsersRepository } from '../users.repository.js';
import { KyselyUsersRepository } from './kysely-users.repository.js';
import { Database } from '../../../database/database.types.js';
import { UsersTransaction } from '../types/users-transaction.js';
import { UsersUnitOfWork } from '../users-unit-of-work.js';

class KyselyUsersTransaction extends UsersTransaction {
  constructor(readonly repository: UsersRepository) {
    super();
  }
}

@Injectable()
export class KyselyUsersUnitOfWork extends UsersUnitOfWork {
  constructor(
    @Inject(DATABASE)
    private readonly db: Kysely<Database>,
  ) {
    super();
  }

  execute<T>(work: (trx: UsersTransaction) => Promise<T>): Promise<T> {
    return this.db.transaction().execute((dbTransaction) => {
      const repository = new KyselyUsersRepository(dbTransaction);
      const trx = new KyselyUsersTransaction(repository);

      return work(trx);
    });
  }

  repositoryFor(trx: UsersTransaction): UsersRepository {
    if (!(trx instanceof KyselyUsersTransaction)) {
      throw new Error('Некорректный контекст Users-транзакции');
    }

    return trx.repository;
  }
}
