serve:   ## open http://localhost:8018
	python3 -m http.server 8018 --directory web

test:    ## compare the positions with NASA/JPL's own
	node --test tests/*.test.mjs

data:    ## download the orbits again (about 140 requests to JPL)
	python3 tools/fetch.py

.PHONY: serve test data
