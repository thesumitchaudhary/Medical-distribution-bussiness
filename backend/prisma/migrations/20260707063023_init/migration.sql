-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DENIED');

-- CreateTable
CREATE TABLE "store_details" (
    "id" UUID NOT NULL,
    "storeName" VARCHAR(50),
    "personName" VARCHAR(50),
    "contact" VARCHAR(15),
    "email" VARCHAR(150) NOT NULL,
    "password" TEXT NOT NULL,
    "add1" TEXT,
    "verified_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailOTP" (
    "id" UUID NOT NULL,
    "adminId" UUID NOT NULL,
    "otp" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailOTP_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adminregi" (
    "id" UUID NOT NULL,
    "adminName" VARCHAR(50) NOT NULL,
    "email" VARCHAR(100) NOT NULL,
    "password" TEXT NOT NULL,

    CONSTRAINT "adminregi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_details" (
    "id" UUID NOT NULL,
    "adminId" UUID NOT NULL,
    "productName" VARCHAR(50),
    "quantity" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sk_bills" (
    "id" UUID NOT NULL,
    "storePersonId" UUID NOT NULL,
    "billNo" VARCHAR(200) NOT NULL DEFAULT '',
    "productName" VARCHAR(200) NOT NULL DEFAULT '',
    "pdPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "productQuantity" INTEGER NOT NULL DEFAULT 0,
    "productTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dateData" TIMESTAMP(3),

    CONSTRAINT "sk_bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_details" (
    "id" UUID NOT NULL,
    "storePersonId" UUID NOT NULL,
    "productName" VARCHAR(50) NOT NULL DEFAULT '',
    "productQuantity" INTEGER NOT NULL,
    "date" TIMESTAMP(3),
    "status" BOOLEAN NOT NULL DEFAULT false,
    "isDeny" BOOLEAN NOT NULL DEFAULT false,
    "billsId" VARCHAR(200) DEFAULT '',

    CONSTRAINT "product_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_details" (
    "id" UUID NOT NULL,
    "productName" VARCHAR(50) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "date" VARCHAR(50),
    "totalPrice" VARCHAR(50),

    CONSTRAINT "sales_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "filter_date" (
    "id" UUID NOT NULL,
    "filterDataDate" VARCHAR(50),

    CONSTRAINT "filter_date_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_model" (
    "id" UUID NOT NULL,
    "firstName" VARCHAR(100) NOT NULL,
    "email" VARCHAR(100) NOT NULL DEFAULT '',
    "mobileNo" INTEGER NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "store" VARCHAR(100) NOT NULL,

    CONSTRAINT "profile_model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_filter" (
    "id" UUID NOT NULL,
    "productName" VARCHAR(50),

    CONSTRAINT "sale_filter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "store_details_email_key" ON "store_details"("email");

-- CreateIndex
CREATE INDEX "EmailOTP_adminId_idx" ON "EmailOTP"("adminId");

-- CreateIndex
CREATE UNIQUE INDEX "adminregi_adminName_key" ON "adminregi"("adminName");

-- CreateIndex
CREATE UNIQUE INDEX "adminregi_email_key" ON "adminregi"("email");

-- AddForeignKey
ALTER TABLE "EmailOTP" ADD CONSTRAINT "EmailOTP_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "adminregi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_details" ADD CONSTRAINT "stock_details_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "adminregi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sk_bills" ADD CONSTRAINT "sk_bills_storePersonId_fkey" FOREIGN KEY ("storePersonId") REFERENCES "store_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_details" ADD CONSTRAINT "product_details_storePersonId_fkey" FOREIGN KEY ("storePersonId") REFERENCES "store_details"("id") ON DELETE CASCADE ON UPDATE CASCADE;
