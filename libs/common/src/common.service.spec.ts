import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { CommonService } from './common.service';

describe('CommonService', () => {
  let service: CommonService;

  let moduleRef: TestingModule;

  afterEach(async () => {
    await moduleRef?.close();
  });

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      providers: [CommonService],
    }).compile();

    service = moduleRef.get<CommonService>(CommonService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
