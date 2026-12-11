import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined");
}

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({
  adapter,
});

const categories = [
  {
    name: "Pain Relief",
    description: "Medicines and products for pain management.",
  },
  {
    name: "Heart Care",
    description: "Medicines and products for cardiovascular health.",
  },
  {
    name: "Diabetes",
    description: "Medicines and products for diabetes management.",
  },
  {
    name: "Baby Care",
    description: "Healthcare products and essentials for babies.",
  },
  {
    name: "Healthcare",
    description: "General healthcare medicines and products.",
  },
  {
    name: "Immunity",
    description: "Products supporting immune health.",
  },
];

const medicines = [
  {
    name: "Paracetamol 500mg",
    category: "Pain Relief",
    description:
      "Paracetamol tablets for temporary relief of minor aches and fever.",
    price: 120,
    stock: 100,
    requiresPrescription: false,
  },
  {
    name: "Ibuprofen 200mg",
    category: "Pain Relief",
    description:
      "Ibuprofen tablets for temporary relief of minor pain and inflammation.",
    price: 150,
    stock: 80,
    requiresPrescription: false,
  },
  {
    name: "Diclofenac 1% Gel",
    category: "Pain Relief",
    description:
      "Topical diclofenac gel for localized muscle and joint discomfort.",
    price: 240,
    stock: 60,
    requiresPrescription: false,
  },
  {
    name: "Naproxen 250mg",
    category: "Pain Relief",
    description:
      "Naproxen tablets; use only as directed by a healthcare professional.",
    price: 180,
    stock: 50,
    requiresPrescription: true,
  },
  {
    name: "Amlodipine 5mg",
    category: "Heart Care",
    description: "Prescription amlodipine tablets for cardiovascular care.",
    price: 220,
    stock: 60,
    requiresPrescription: true,
  },
  {
    name: "Atorvastatin 10mg",
    category: "Heart Care",
    description:
      "Prescription atorvastatin tablets for cholesterol management.",
    price: 280,
    stock: 50,
    requiresPrescription: true,
  },
  {
    name: "Losartan 50mg",
    category: "Heart Care",
    description: "Prescription losartan tablets for cardiovascular care.",
    price: 260,
    stock: 50,
    requiresPrescription: true,
  },
  {
    name: "Aspirin 75mg",
    category: "Heart Care",
    description:
      "Low-dose aspirin tablets; use only under professional guidance.",
    price: 90,
    stock: 70,
    requiresPrescription: true,
  },
  {
    name: "Metformin 500mg",
    category: "Diabetes",
    description: "Prescription metformin tablets for blood glucose management.",
    price: 180,
    stock: 70,
    requiresPrescription: true,
  },
  {
    name: "Gliclazide 80mg",
    category: "Diabetes",
    description:
      "Prescription gliclazide tablets for blood glucose management.",
    price: 240,
    stock: 50,
    requiresPrescription: true,
  },
  {
    name: "Sitagliptin 100mg",
    category: "Diabetes",
    description:
      "Prescription sitagliptin tablets for blood glucose management.",
    price: 650,
    stock: 40,
    requiresPrescription: true,
  },
  {
    name: "Glimepiride 1mg",
    category: "Diabetes",
    description:
      "Prescription glimepiride tablets for blood glucose management.",
    price: 190,
    stock: 50,
    requiresPrescription: true,
  },
  {
    name: "Baby Paracetamol Suspension",
    category: "Baby Care",
    description:
      "Paracetamol oral suspension for children; follow the product label and professional advice.",
    price: 160,
    stock: 50,
    requiresPrescription: false,
  },
  {
    name: "Infant Saline Nasal Drops",
    category: "Baby Care",
    description:
      "Sterile saline drops formulated for gentle nasal moisturization.",
    price: 130,
    stock: 60,
    requiresPrescription: false,
  },
  {
    name: "Zinc Oxide Baby Cream",
    category: "Baby Care",
    description: "Protective zinc oxide cream for everyday baby skin care.",
    price: 210,
    stock: 45,
    requiresPrescription: false,
  },
  {
    name: "Baby Vitamin D Drops",
    category: "Baby Care",
    description:
      "Vitamin D drops for infants; use according to label and healthcare professional guidance.",
    price: 320,
    stock: 40,
    requiresPrescription: false,
  },
  {
    name: "Oral Rehydration Salts",
    category: "Healthcare",
    description:
      "Oral rehydration salts sachet for preparing a rehydration drink as directed on the pack.",
    price: 35,
    stock: 150,
    requiresPrescription: false,
  },
  {
    name: "Cetirizine 10mg",
    category: "Healthcare",
    description:
      "Cetirizine tablets for temporary relief of common allergy symptoms.",
    price: 80,
    stock: 80,
    requiresPrescription: false,
  },
  {
    name: "Antacid Chewable Tablets",
    category: "Healthcare",
    description:
      "Chewable antacid tablets for occasional indigestion and heartburn.",
    price: 110,
    stock: 80,
    requiresPrescription: false,
  },
  {
    name: "Povidone-Iodine Antiseptic Solution",
    category: "Healthcare",
    description:
      "Povidone-iodine solution for external antiseptic use; follow label directions.",
    price: 175,
    stock: 50,
    requiresPrescription: false,
  },
  {
    name: "Vitamin C 500mg",
    category: "Immunity",
    description: "Vitamin C supplement tablets for daily nutritional support.",
    price: 250,
    stock: 70,
    requiresPrescription: false,
  },
  {
    name: "Vitamin D3 1000 IU",
    category: "Immunity",
    description:
      "Vitamin D3 supplement tablets to support daily nutritional needs.",
    price: 300,
    stock: 60,
    requiresPrescription: false,
  },
  {
    name: "Zinc 20mg",
    category: "Immunity",
    description: "Zinc supplement tablets for daily nutritional support.",
    price: 190,
    stock: 60,
    requiresPrescription: false,
  },
  {
    name: "Daily Multivitamin Tablets",
    category: "Immunity",
    description:
      "Multivitamin supplement containing a blend of essential vitamins and minerals.",
    price: 420,
    stock: 50,
    requiresPrescription: false,
  },
];

async function main() {
  const categoryIds = new Map<string, number>();

  for (const category of categories) {
    const savedCategory = await prisma.category.upsert({
      where: {
        name: category.name,
      },
      update: {
        description: category.description,
      },
      create: category,
    });
    categoryIds.set(category.name, savedCategory.id);
  }

  for (const medicine of medicines) {
    const categoryId = categoryIds.get(medicine.category);

    if (categoryId === undefined) {
      throw new Error(`Unknown medicine category: ${medicine.category}`);
    }

    const image =
      `/medicines/${medicine.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}.svg`;

    const existingMedicine = await prisma.medicine.findFirst({
      where: {
        name: medicine.name,
        categoryId,
      },
      select: {
        id: true,
      },
    });

    const data = {
      description: medicine.description,
      price: medicine.price,
      requiresPrescription: medicine.requiresPrescription,
      image,
    };

    if (existingMedicine) {
      await prisma.medicine.update({
        where: {
          id: existingMedicine.id,
        },
        data,
      });
    } else {
      await prisma.medicine.create({
        data: {
          name: medicine.name,
          ...data,
          stock: medicine.stock,
          categoryId,
        },
      });
    }
  }

  console.log(
    `Seeded ${categories.length} categories and ${medicines.length} medicines successfully.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
