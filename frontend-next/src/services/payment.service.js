import apiClient from "@/services/api/client";

async function getPayments(token) {
  return apiClient.get(
    "/payments/",
    apiClient.withAuth(token)
  );
}

async function startPayment(token, orderId, gateway = "mock") {
  return apiClient.post(
    "/payments/start/",
    {
      order: orderId,
      gateway,
    },
    apiClient.withAuth(token)
  );
}

const paymentService = {
  getPayments,
  startPayment,
};

export default paymentService;
