import { Inngest } from "inngest";

// Create a client to send and receive events
export const inngest = new Inngest({ id: "my-app",name:"AI Agent Full Stack Finance Platform",

    retryFunction:async(attempt)=>({delay:Math.pow(2,attempt)*1000,MaxAttempts:2,})
 });