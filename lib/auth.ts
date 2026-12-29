import { betterAuth } from "better-auth"
import { bearer } from "better-auth/plugins"
import { MongoClient } from "mongodb"
import { mongodbAdapter } from "@better-auth/mongo-adapter"

const client = new MongoClient(process.env.DATABASE_URL as string)
const db = client.db("pixelmart")

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "Buyer",
        input: false,
      },
      status: {
        type: "string",
        required: true,
        defaultValue: "Active",
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {},
  plugins: [bearer()],
})
