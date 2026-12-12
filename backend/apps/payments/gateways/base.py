from abc import ABC, abstractmethod


class BasePaymentGateway(ABC):
    gateway_name = None

    @abstractmethod
    def create_payment(self, attempt, callback_url):
        """Create a provider payment and return its redirect information."""
        raise NotImplementedError

    @abstractmethod
    def verify_payment(self, attempt, callback_data):
        """Verify payment with the provider and return a normalized result."""
        raise NotImplementedError
