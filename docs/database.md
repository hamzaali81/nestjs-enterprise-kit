# Database Guide — use any database

This kit ships a **driver-agnostic persistence layer**. Domain services depend
only on the `IRepository<T>` port (`src/shared/interfaces/repository.interface.ts`);
concrete repositories in the infrastructure layer implement it with the ORM/ODM
of your choice. Swap the backing store without touching business logic.

## Supported backends

| Backend | Library | Base repository | Best for |
| --- | --- | --- | --- |
| PostgreSQL / MySQL / MariaDB / MSSQL / SQLite | **TypeORM** | `BaseTypeOrmRepository` | Rich SQL, migrations, decorators, existing entities |
| PostgreSQL / MySQL | **Prisma** | `BasePrismaRepository` | Type-safety, DX, generated client |
| MongoDB | **Mongoose** | `BaseMongooseRepository` | Document data, flexible schemas |

All three implement the **same** `IRepository<T>` contract:
`findById · findOne · findAll · findByConditions · create · update · delete ·
softDelete · count · exists`.

## Choosing a driver

- **Greenfield, type-safety first →** Prisma. Set `DATABASE_URL`, run
  `npm run prisma:migrate`, extend `BasePrismaRepository`.
- **Complex SQL, custom query builders, multi-DB →** TypeORM (default, already
  wired in `DatabaseModule`).
- **Document store →** import `MongoDbModule`, register schemas with
  `MongooseModule.forFeature`, extend `BaseMongooseRepository`.

You can run **more than one at once** (e.g. Postgres for transactional data +
Mongo for event/audit streams). Each base repo is independent.

## Writing a repository (Prisma example)

```ts
@Injectable()
export class UserPrismaRepository extends BasePrismaRepository<User> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.user); // pass the model delegate
  }

  // Domain-specific queries beyond the generic contract:
  findByEmail(email: string) {
    return this.prisma.user.findFirst({ where: { email, deletedAt: null } });
  }
}
```

TypeORM and Mongoose follow the same shape — pass a `Repository<T>` or a
Mongoose `Model` to the respective base class.

## Robust querying — what's built in

- **Bounded pagination.** Every list query clamps `limit` to ≤ 100 and
  defaults sensibly, so a client can't ask for a million rows.
- **Consistent totals.** The Prisma base runs `count` + page in one
  `$transaction` so pagination metadata is correct under concurrent writes.
- **Keyset (cursor) pagination** (`findByCursor`) for deep/hot tables — avoids
  the O(n) cost of large `OFFSET`s.
- **Soft delete** via a `deletedAt` convention, filtered out of every read.
- **Lean reads** on Mongoose (plain objects, no hydration overhead).
- **Slow-query surfacing.** TypeORM logs any query > 2s (`maxQueryExecutionTime`),
  and `statement_timeout` (15s) kills runaway queries at the DB.

## Transactions

Multi-table writes must be atomic. Use the provided helpers instead of
hand-rolling query runners.

**TypeORM — `UnitOfWork`:**

```ts
await this.unitOfWork.executeWithRetry(async (manager) => {
  const wallet = await manager.findOneOrFail(Wallet, { where: { id }, lock: { mode: 'pessimistic_write' } });
  wallet.balance -= amount;
  await manager.save(wallet);
  await manager.insert(LedgerEntry, { walletId: id, amount: -amount, /* … */ });
}, 'SERIALIZABLE'); // money movement → strongest isolation + retry on 40001
```

**Prisma:** `repo.transaction(async (tx) => { … })`
**Mongoose:** `repo.withTransaction(async (session) => { … })` (replica set required).

## Connection pooling & read replicas

- Pool size via `DB_MAX_CONNECTIONS` (TypeORM `extra.max`, Mongoose `maxPoolSize`).
- Set `DB_READ_REPLICA_HOSTS` (comma-separated) to enable read/write splitting:
  writes go to the master, reads fan out to replicas automatically.

## Migrations

- **TypeORM:** `npm run migration:generate -- src/infrastructure/database/typeorm/migrations/Name`
  then `npm run migration:run`. Never enable `synchronize` in production.
- **Prisma:** `npm run prisma:migrate` (dev) / `prisma migrate deploy` (prod).
