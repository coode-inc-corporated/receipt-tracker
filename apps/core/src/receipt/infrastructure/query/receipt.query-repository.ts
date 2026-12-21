import { Injectable } from "@nestjs/common";

@Injectable()
export class ReceiptQueryRepository {
    constructor(){}

    async findReceiptById(userId:any, receiptId: any){
        return 'Номер чека и подробная информация'
    }

    async findReceiptsListById(userId: any){
        return 'Список чеков'
    }
}