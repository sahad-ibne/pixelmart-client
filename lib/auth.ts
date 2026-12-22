import { betterAuth } from "better-auth"
import { MongoClient } from "mongodb"
import { mongodbAdapter } from "@better-auth/mongo-adapter"

const client = new MongoClient(process.env.DATABASE_URL as string)
const db = client.db("pixelmart")

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  //...other options
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {},
})
