# Pixl.js host regression tests

These tests exercise the firmware functions and littlefs revision used by cylin577/pixl.js. They run on a desktop with Python 3 and a C11 host compiler (GCC or Clang). The storage fixture uses synthetic data and a RAM block device. The BLE fixture substitutes the Nordic calls and records the request to enter DFU. Running the tests needs neither a board nor an ARM SDK.

## Run on the firmware you are reviewing

From a checkout of cylin577/pixl.js, on a local review branch:

```sh
git fetch https://github.com/bluecyber81/pixl.js.git refs/heads/codex/cylin577-host-tests
git cherry-pick FETCH_HEAD
git submodule update --init -- fw/components/chameleon-ultra fw/components/littlefs
python3 tests/allmiibo/card/run.py
python3 tests/allmiibo/ble/test_ble.py
python3 tests/allmiibo/storage/run.py
```

The cherry-pick adds only this test directory. Alternatively, keep the tests in a separate checkout and pass `--source /path/to/cylin577-pixl.js` to each script. Set `CC=clang` to select Clang. On Windows, use `python` and a host GCC or MinGW-targeting Clang.

## What was observed

| Suite | Coverage | On cylin577/pixl.js at `25ff4d5` |
| --- | --- | --- |
| Card save | Real MIFARE Classic save callback, transaction function and CRC code with a simulated record store. Save a changed card, save again without changes, then exercise normal and shadow writes across two injected storage failures and a retry. | The ordinary save passed. Both retry cases failed. In each case only one write reached the store in three attempts and the stored bytes remained stale after the store recovered. The runner reports each result and exits with status 1. |
| BLE | Actual PixLink connection and pending-notification handlers, MTU event handler and application-side DFU handler. Checks normal TX backpressure, disconnect/reconnect, subscription restoration, MTUs 23/185/250, another link's MTU event, then the acknowledgement and TX-ready sequence before entering DFU. | All three groups passed. |
| Storage | The fork's own littlefs on its RAM block device. Write 8,221 bytes and a 128-byte attribute, close and remount, reject a metadata program operation, check the old value, retry, rename, remount and compare the payload and metadata again. | Passed. The fixture uses the public littlefs API and requires no PFS1 layout or migration. |

For a passing card-save reference, the same harness passed all three cases against [the Allmiibo source at e1ddceb6](https://github.com/bluecyber81/pixl.js/tree/e1ddceb6ae1246dd38cdbe4d2b917fd2587c96d4). From the test checkout, run `python3 tests/allmiibo/card/run.py --source /path/to/that-checkout`. The reference vendors its Chameleon source. The upstream checkout uses its pinned Chameleon submodule.

These are host results. Actual OLED/LCD rendering, radio timing, power loss and a bootloader accepting an OTA remain device checks.

## Original downstream cases

[Card-save transactions](https://github.com/bluecyber81/pixl.js/blob/e1ddceb6ae1246dd38cdbe4d2b917fd2587c96d4/fw/tests/de3/test_card_save_transactions_de354.py) · [BLE session cleanup](https://github.com/bluecyber81/pixl.js/blob/e1ddceb6ae1246dd38cdbe4d2b917fd2587c96d4/fw/tests/de3/test_ble_session_de326.py) · [MTU boundaries](https://github.com/bluecyber81/pixl.js/blob/e1ddceb6ae1246dd38cdbe4d2b917fd2587c96d4/fw/tests/de3/test_ble_mtu.py) · [DFU transfer lifecycle](https://github.com/bluecyber81/pixl.js/blob/e1ddceb6ae1246dd38cdbe4d2b917fd2587c96d4/fw/tests/de3/test_dfu_transfer_guard.py) · [littlefs storage checks](https://github.com/bluecyber81/pixl.js/blob/e1ddceb6ae1246dd38cdbe4d2b917fd2587c96d4/fw/tests/de3/lfs_wear_de355.c)
