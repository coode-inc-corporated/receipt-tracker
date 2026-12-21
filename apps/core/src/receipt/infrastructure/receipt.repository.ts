import { Injectable } from "@nestjs/common";

@Injectable()
export class ReceiptRepository {
    constructor(){}

    async saveReceipt(receiptDetail: any){
        return 'id чека'
    }
}