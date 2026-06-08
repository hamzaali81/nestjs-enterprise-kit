/**
 * User Service
 *
 * WHY: Domain service encapsulating user business logic.
 * Follows DDD by keeping domain rules in the service layer,
 * not in controllers or repositories.
 *
 * CQRS: Command operations (create, update, delete) emit events.
 * Query operations use read-optimized paths with caching.
 */
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { User } from '../entities/user.entity';
import { CreateUserDto, UpdateUserDto } from '../dtos/user.dto';
import { HashUtil } from '../../../shared/utils/hash.util';
import { CacheService } from '../../../infrastructure/cache/cache.service';
import { CACHE_KEYS, APP_CONSTANTS } from '../../../shared/constants/app.constants';
import {
  ConflictException,
  EntityNotFoundException,
} from '../../../shared/exceptions/base.exception';
import { IPaginationOptions, IPaginatedResult } from '../../../shared/interfaces/response.interface';
import { buildPaginationMeta } from '../../../shared/utils/pagination.util';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly cache: CacheService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    // Check uniqueness
    const existing = await this.userRepository.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException(`User with email ${dto.email} already exists`);
    }

    // Hash password
    const hashedPassword = await HashUtil.hash(dto.password);

    const user = this.userRepository.create({
      ...dto,
      password: hashedPassword,
    });

    const saved = await this.userRepository.save(user);

    this.eventEmitter.emit('user.created', { userId: saved.id, email: saved.email });
    this.logger.log(`User created: ${saved.id}`);

    return saved;
  }

  async findById(id: string): Promise<User> {
    const cacheKey = `${CACHE_KEYS.USER_PREFIX}${id}`;

    return this.cache.getOrSet(
      cacheKey,
      async () => {
        const user = await this.userRepository.findOne({ where: { id } });
        if (!user) throw new EntityNotFoundException('User', id);
        return user;
      },
      APP_CONSTANTS.CACHE_TTL_MEDIUM,
    );
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findAll(options: IPaginationOptions): Promise<IPaginatedResult<User>> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const sortBy = options.sortBy || 'createdAt';
    const sortOrder = options.sortOrder || 'DESC';

    const queryBuilder = this.userRepository.createQueryBuilder('user');

    if (options.cursor) {
      queryBuilder.where('user.id > :cursor', { cursor: options.cursor });
    }

    const [data, total] = await queryBuilder
      .orderBy(`user.${sortBy}`, sortOrder as 'ASC' | 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      meta: buildPaginationMeta(total, options),
    };
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);

    if (dto.password) {
      dto.password = await HashUtil.hash(dto.password);
    }

    Object.assign(user, dto);
    const updated = await this.userRepository.save(user);

    // Invalidate cache
    await this.cache.invalidate(`${CACHE_KEYS.USER_PREFIX}${id}`);

    this.eventEmitter.emit('user.updated', { userId: id, changes: Object.keys(dto) });
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.findById(id); // Ensure exists
    await this.userRepository.softDelete(id);
    await this.cache.invalidate(`${CACHE_KEYS.USER_PREFIX}${id}`);
    this.eventEmitter.emit('user.deleted', { userId: id });
  }

  async validateCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: { email },
      select: ['id', 'email', 'password', 'roles', 'permissions', 'status'],
    });

    if (!user) return null;
    if (user.isLocked()) return null;

    const isValid = await HashUtil.compare(password, user.password);
    if (!isValid) return null;

    return user;
  }
}
