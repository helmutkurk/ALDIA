FLUTTER ?= mise exec -- flutter

.PHONY: lint test web

API_BASE_URL ?= http://localhost:8000/api
PUBLIC_PORTAL_URL ?= http://localhost:5173/

lint:
	$(FLUTTER) analyze --no-pub

test:
	$(FLUTTER) test --no-pub

# Browser preview of the app for testing from any phone (see README, Web preview).
web:
	$(FLUTTER) build web --release --no-pub --base-href /app/ --no-web-resources-cdn \
		--dart-define=API_BASE_URL=$(API_BASE_URL) --dart-define=PUBLIC_PORTAL_URL=$(PUBLIC_PORTAL_URL)
