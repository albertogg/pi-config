SHELL := /usr/bin/env bash

.PHONY: tree pack

tree:
	@find . -maxdepth 4 \( -path './.git' -o -path './node_modules' \) -prune -o -print | sed 's#^./##' | sort

pack:
	npm pack --dry-run
