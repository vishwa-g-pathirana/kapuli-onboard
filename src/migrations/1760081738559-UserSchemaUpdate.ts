import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserSchemaUpdate1760081738559 implements MigrationInterface {
  name = 'UserSchemaUpdate1760081738559';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "auth" DROP COLUMN "refreshToken"`);
    await queryRunner.query(`ALTER TABLE "auth" ADD "refreshToken" text`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "auth" DROP COLUMN "refreshToken"`);
    await queryRunner.query(`ALTER TABLE "auth" ADD "refreshToken" character varying`);
  }
}
