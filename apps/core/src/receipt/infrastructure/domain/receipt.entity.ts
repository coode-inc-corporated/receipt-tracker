import { Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('receipts')
export class Receipt {
  @PrimaryGeneratedColumn('uuid')
  id: string;
  static create(data: any) {
    return 'какой-то чек';
  }
}
