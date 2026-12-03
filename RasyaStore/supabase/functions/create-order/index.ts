import { withSupabase } from "npm:@supabase/server@1";

export default {
  fetch: withSupabase({ auth: "publishable" }, async (request, context) => {
    if (request.method !== "POST") {
      return Response.json({ error: "Method tidak didukung." }, { status: 405 });
    }
    const bodyLength = Number(request.headers.get("content-length") || 0);
    if (bodyLength > 4096) return Response.json({ error: "Data pesanan terlalu besar." }, { status: 413 });

    try {
      const body = await request.json();
      const productId = typeof body.product_id === "string" ? body.product_id : "";
      const customerName = typeof body.customer_name === "string" ? body.customer_name.trim() : "";
      const customerContact = typeof body.customer_contact === "string" ? body.customer_contact.trim() : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId)) {
        return Response.json({ error: "Produk tidak valid." }, { status: 400 });
      }
      const digitCount = customerContact.replace(/\D/g, "").length;
      if (customerName.length < 1 || customerName.length > 160 || digitCount < 7 || digitCount > 20 || customerContact.length > 40) {
        return Response.json({ error: "Nama atau kontak tidak valid." }, { status: 400 });
      }

      const { data, error } = await context.supabaseAdmin.rpc("create_public_order", {
        p_product_id: productId,
        p_customer_name: customerName,
        p_customer_contact: customerContact,
      }).single();
      if (error) {
        const limited = error.message.includes("Batas pesanan");
        const unavailable = error.message.includes("Produk tidak tersedia");
        return Response.json({ error: limited ? "Batas pesanan sementara tercapai. Coba lagi nanti." : unavailable ? "Produk sudah tidak tersedia." : "Pesanan belum dapat dibuat." }, {
          status: limited ? 429 : unavailable ? 409 : 400,
        });
      }
      return Response.json({ id: data.id, order_code: data.order_code, total: data.total });
    } catch (error) {
      console.error("[RasyaStore] Create order failed:", error instanceof Error ? error.message : "unknown error");
      return Response.json({ error: "Layanan pesanan belum siap." }, { status: 500 });
    }
  }),
};
