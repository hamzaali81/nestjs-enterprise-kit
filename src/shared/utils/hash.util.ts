import * as bcrypt from 'bcryptjs';

export class HashUtil {
  static async hash(data: string, rounds = 12): Promise<string> {
    return bcrypt.hash(data, rounds);
  }

  static async compare(data: string, hash: string): Promise<boolean> {
    return bcrypt.compare(data, hash);
  }
}
