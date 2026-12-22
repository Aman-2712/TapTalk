from app.core.adaptive_registry import (
    language_registry,
    provider_registry_config,
    sign_language_registry,
)


def test_language_registry_contains_configured_languages():
    registry = language_registry()
    assert "en-IN" in registry
    assert "hi-IN" in registry
    assert "te-IN" in registry
    assert registry["te-IN"]["native_script"] == "Telugu"


def test_sign_language_registry_is_extensible_configuration():
    registry = sign_language_registry()
    assert "ISL" in registry
    assert registry["ISL"]["landmark_config"]["hands"] == 2


def test_provider_registry_is_priority_sorted():
    providers = provider_registry_config()
    assert providers
    assert providers == sorted(providers, key=lambda item: item["priority"])
    assert all(item["free"] is True for item in providers)


def test_locality_regional_resource_is_explicit():
    from app.knowledge.regional_resources import get_regional_vocabulary
    assert get_regional_vocabulary("Telangana", "te-IN")["rice"] == "బువ్వ"
    assert get_regional_vocabulary("Unknown", "en-IN") == {}
