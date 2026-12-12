from .mock import MockGateway


_GATEWAYS = {
    "mock": MockGateway,
}


def get_gateway(gateway_name):
    gateway_class = _GATEWAYS.get(gateway_name)
    if gateway_class is None:
        raise ValueError("Unsupported payment gateway.")
    return gateway_class()
