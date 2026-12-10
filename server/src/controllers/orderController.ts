import type { Response } from "express";
import prisma from "../lib/prisma.js";
import type { AuthRequest } from "../middleware/authMiddleware.js";

const parseCoordinate = (value: unknown): number | null => {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

export const createOrder = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const { items, shippingAddress, phone, paymentMethod } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: "Order must contain at least one item" });
    }
    if (!shippingAddress || !phone) {
      return res
        .status(400)
        .json({ message: "Shipping address and phone are required" });
    }

    // Validate stock and compute total server-side (never trust client prices)
    let totalAmount = 0;
    const orderItemsData: {
      medicineId: number;
      quantity: number;
      price: number;
    }[] = [];

    // Looked up at most once, and only if an item needs a prescription
    let hasApprovedPrescription: boolean | null = null;

    for (const item of items) {
      const medicineId = Number(item.medicineId);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(medicineId) ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return res.status(400).json({ message: "Invalid item in order" });
      }

      const medicine = await prisma.medicine.findUnique({
        where: { id: medicineId },
      });
      if (!medicine) {
        return res
          .status(404)
          .json({ message: `Medicine ${medicineId} not found` });
      }
      if (medicine.stock < quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${medicine.name}. Only ${medicine.stock} left.`,
        });
      }

      // Prescription check
      if (medicine.requiresPrescription) {
        if (hasApprovedPrescription === null) {
          const approved = await prisma.prescription.findFirst({
            where: { userId, status: "APPROVED" },
            select: { id: true },
          });
          hasApprovedPrescription = approved !== null;
        }

        if (!hasApprovedPrescription) {
          return res.status(403).json({
            message: `${medicine.name} requires an approved prescription before it can be ordered.`,
          });
        }
      }

      const price = Number(medicine.price);
      totalAmount += price * quantity;
      orderItemsData.push({ medicineId, quantity, price });
    }

    // Create order + decrement stock in a single transaction
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          userId,
          totalAmount,
          shippingAddress,
          phone,
          paymentMethod: paymentMethod === "ONLINE" ? "ONLINE" : "COD",
          latitude: parseCoordinate(req.body.latitude),
          longitude: parseCoordinate(req.body.longitude),
          items: {
            create: orderItemsData,
          },
        },
        include: { items: { include: { medicine: true } } },
      });

      for (const item of orderItemsData) {
        await tx.medicine.update({
          where: { id: item.medicineId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return created;
    });

    return res.status(201).json(order);
  } catch (error) {
    console.error("Create order error:", error);
    return res.status(500).json({ message: "Failed to create order" });
  }
};

export const getMyOrders = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.auth?.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const orders = await prisma.order.findMany({
      where: { userId },
      include: { items: { include: { medicine: true } } },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get my orders error:", error);
    return res.status(500).json({ message: "Failed to fetch orders" });
  }
};

export const getAllOrders = async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status =
      typeof req.query.status === "string"
        ? req.query.status.toUpperCase()
        : "ALL";
    const allowedStatuses = ["PENDING", "CONFIRMED", "DELIVERED", "CANCELLED"];

    const where: {
      status?: "PENDING" | "CONFIRMED" | "DELIVERED" | "CANCELLED";
      OR?: Array<
        | { id: number }
        | { phone: { contains: string; mode: "insensitive" } }
        | { shippingAddress: { contains: string; mode: "insensitive" } }
        | {
            user: {
              OR: Array<
                | { name: { contains: string; mode: "insensitive" } }
                | { email: { contains: string; mode: "insensitive" } }
              >;
            };
          }
      >;
    } = {};

    if (allowedStatuses.includes(status)) {
      where.status = status as
        | "PENDING"
        | "CONFIRMED"
        | "DELIVERED"
        | "CANCELLED";
    }

    if (search) {
      const numericId = Number(search);
      const searchFilters: typeof where.OR = [];

      if (Number.isInteger(numericId) && numericId > 0) {
        searchFilters.push({ id: numericId });
      }

      searchFilters.push(
        { phone: { contains: search, mode: "insensitive" } },
        { shippingAddress: { contains: search, mode: "insensitive" } },
        {
          user: {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          },
        },
      );

      where.OR = searchFilters;
    }

    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          items: {
            include: {
              medicine: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);

    return res.status(200).json({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get all orders error:", error);

    return res.status(500).json({
      message: "Failed to fetch orders",
    });
  }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response) => {
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const allowedStatuses = ["PENDING", "CONFIRMED", "DELIVERED", "CANCELLED"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const existingOrder = await prisma.order.findUnique({
      where: {
        id: orderId,
      },
      include: {
        items: true,
      },
    });

    if (!existingOrder) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    const allowedTransitions: Record<string, string[]> = {
      PENDING: ["PENDING", "CONFIRMED", "CANCELLED"],
      CONFIRMED: ["CONFIRMED", "DELIVERED", "CANCELLED"],
      DELIVERED: ["DELIVERED"],
      CANCELLED: ["CANCELLED"],
    };

    if (!allowedTransitions[existingOrder.status].includes(status)) {
      return res.status(409).json({
        message: `Cannot change order status from ${existingOrder.status} to ${status}`,
      });
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      if (existingOrder.status !== "CANCELLED" && status === "CANCELLED") {
        for (const item of existingOrder.items) {
          await tx.medicine.update({
            where: { id: item.medicineId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return tx.order.update({
        where: {
          id: orderId,
        },
        data: {
          status,
        },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          include: {
            medicine: true,
          },
        },
      },
    });
    });

    return res.status(200).json({
      message: "Order status updated successfully",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(500).json({
      message: "Failed to update order status",
    });
  }
};
