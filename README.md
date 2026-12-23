# ngspice-runner

Grading service for the Moodle question type qtype_ngspice. It uses the same ngspice build as the browser plugin.

## Docker
    docker network ls        # find the network of the Moodle container
    echo "NGSPICE_SECRET=$(openssl rand -hex 24)" > .env
    echo "MOODLE_NETWORK=name_of_the_network" >> .env
    docker compose up -d --build
Address for Moodle: http://ngspice-runner:8095

## Without Docker (Node.js 20 or newer)
    sudo cp -r . /opt/ngspice-runner
    echo "NGSPICE_SECRET=$(openssl rand -hex 24)" | sudo tee /etc/ngspice-runner.env; sudo chmod 600 /etc/ngspice-runner.env
    sudo cp ngspice-runner.service /etc/systemd/system/ && sudo systemctl enable --now ngspice-runner
Address for Moodle: http://127.0.0.1:8095

## Settings (environment)
NGSPICE_SECRET (required), PORT 8095, HOST 127.0.0.1 (0.0.0.0 in Docker), NGSPICE_TIMEOUT 15 s for one answer,
NGSPICE_PARALLEL answers at a time (default: number of CPU cores, at most 4). Each can need 300 MB, so raise the memory
limit in docker-compose.yml or ngspice-runner.service together with it.

After an update of filter_ngspice, copy its amd/src/schematic.js here as well.
