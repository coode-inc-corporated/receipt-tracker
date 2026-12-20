import { Injectable } from "@nestjs/common";

@Injectable()
export class ProccesRequestRepository {
    constructor(){}

    async saveReceipt(receiptDetail: any){
        return 'id чека'
    }
}