import { Injectable } from '@nestjs/common';

@Injectable()
export class AiService {
    constructor(){}

    async uploadFile(file: any){
        return true
    }
}
