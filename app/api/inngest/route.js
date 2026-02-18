import {serve}from "inngest/next";
import{inngest}from "@/lib/inngest/client";

export const{GET,POST,PUT}=serve({
    client:inngest,
    functions:[
    
        /*your Functions will be passed here later*/
        helloWorld
    ]
});