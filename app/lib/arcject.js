import arcjet, { tokenBucket } from "@arcjet/next";
const aj = arcjet({
    key:process.env.ARCJECT_KEY,
    Characteristics:["userId"],
    rules:[
        tokenBucket({
            mode:"LIVE",
            refillRate:10,
            interval:3600,
            capacity:10,
        })
    ]
})
export default aj;