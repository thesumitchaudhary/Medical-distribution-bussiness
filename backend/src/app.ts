import "./config/env.js";
import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import storeRoute from "./routes/storeRoutes.js";
import adminRoute from "./routes/adminRoutes.js";

// import prisma
import { Prisma } from "./libs/prisma.js";

const PORT = process.env.PORT;
const allowedOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.get("/", (req: Request, res: Response) => {
  res.send("hey it's working right now  ");
});

app.use("/api", storeRoute);
app.use("/api/admin", adminRoute);

const start = async () => {
  try {
    await Prisma.$connect();
    console.log("hey database is connected successfully");
  } catch (error) {
    console.log(
      "Database connection failed - continuing to start server:",
      error,
    );
  }

  app.listen(PORT, () => {
    console.log(`hey server is running on port ${PORT}`);
  });
};

start();
