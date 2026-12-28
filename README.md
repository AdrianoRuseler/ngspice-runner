# ngspice-runner

[![CI](https://github.com/AdrianoRuseler/ngspice-runner/actions/workflows/ci.yml/badge.svg)](https://github.com/AdrianoRuseler/ngspice-runner/actions/workflows/ci.yml)

Grading service for the Moodle question type qtype_ngspice. It uses the same ngspice as the browser plugin
filter_ngspice (ngspice 47), so that a circuit gives the same result on the page and in the grading.

## Docker
    docker network ls        # find the network of the Moodle container
    echo "NGSPICE_SECRET=$(openssl rand -hex 24)" > .env
    echo "MOODLE_NETWORK=name_of_the_network" >> .env
    docker compose up -d --build
Address for Moodle: http://ngspice-runner:8095

To use the published image instead of building it, replace `build: .` in docker-compose.yml with
`image: ruseler/ngspice-runner:0.4.7`.

## Without Docker (Node.js 20 or newer)
    sudo cp -r . /opt/ngspice-runner
    echo "NGSPICE_SECRET=$(openssl rand -hex 24)" | sudo tee /etc/ngspice-runner.env; sudo chmod 600 /etc/ngspice-runner.env
    sudo cp ngspice-runner.service /etc/systemd/system/ && sudo systemctl enable --now ngspice-runner
Address for Moodle: http://127.0.0.1:8095

## Settings (environment)
NGSPICE_SECRET (required), PORT 8095, HOST 127.0.0.1 (0.0.0.0 in Docker), NGSPICE_TIMEOUT 15 s for one answer,
NGSPICE_PARALLEL answers at a time (default: number of CPU cores, at most 4). Each can need 300 MB, so raise the memory
limit in docker-compose.yml or ngspice-runner.service together with it.

After an update of filter_ngspice, copy schematic.js, logic.js, devices.js, opamps.js and models.js of its amd/src and the files of its vendor/ngspice (to the folder ngspice) here as
well. The workflow gives a warning when they differ.

Since version 0.2.0, `SFFM` sources take the frequency of the carrier before that of the signal, as in ngspice 46 and newer. Exchange
the two in older questions. A circuit that ngspice can not calculate, such as two voltage sources in a loop, now fails its checks at
once. Before, it ran into the time limit and needed grading by hand.

## Tests and releases
    npm test

Every push runs the tests and builds the image. To publish a version on Docker Hub:

1. Once: add a Docker Hub access token with read and write permission as the repository secret `DOCKERHUB_TOKEN`
   (Settings > Secrets and variables > Actions).
2. Raise `version` in package.json and merge it to main.
3. Push a tag with the same version: `git tag v0.4.7 && git push origin v0.4.7`.

## Build

```bash
# Run the build 
docker build -t ruseler/ngspice-runner:latest .
```
