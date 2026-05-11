#!/bin/bash
cd "$(dirname "$0")"
git add .
git commit -m "Atualização: $(date '+%d/%m/%Y %H:%M')"
