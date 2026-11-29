/* Real bounded BLE queue + df_core + guarded PackedFS on synthetic NOR.
 * Only radio/notification completion and physical flash are substitutes. */
static void window_cleanup(void) {
    REQUIRE(!window_critical_depth);
    event(DF_EVENT_LINK_DISCONNECTED);
}
static void window_tx(void) {
    REQUIRE(!window_critical_depth);
    event(DF_EVENT_DATA_TRANSMIT_READY);
}
static void window_rx(const uint8_t *bytes, size_t length) {
    REQUIRE(!window_critical_depth && length >= DF_HEADER_LEN && length <= DF_MAX_LEN);
    df_frame_t f = {0};
    memcpy(&f, bytes, length);
    f.length = length - DF_HEADER_LEN;
    send_request(&f);
}
static void window_enqueue(df_frame_t *f) {
    REQUIRE(ble_work_receive((const uint8_t *)f, f->length + DF_HEADER_LEN));
}
static void window_send(df_frame_t *f) {
    window_enqueue(f);
    ble_work_process(window_cleanup);
}
static uint16_t window_u16(const uint8_t *p) { return p[0] | ((uint16_t)p[1] << 8); }
static uint64_t window_u64(const uint8_t *p) {
    uint64_t value = 0;
    for (unsigned i = 0; i < 8; ++i) value |= (uint64_t)p[i] << (8*i);
    return value;
}
static void window_contract_mode(bool staged) {
    const char *parent = staged ? "/~u0123456789" : "/W";
    const size_t parent_len = strlen(parent);
    const uint8_t cap_cmd = staged ? DF_PROTO_CMD_VFS_STAGE_WINDOW_CAP : DF_PROTO_CMD_VFS_WINDOW_CAP;
    const uint8_t create_cmd = staged ? DF_PROTO_CMD_VFS_STAGE_WINDOW_CREATE : DF_PROTO_CMD_VFS_WINDOW_CREATE;
    const uint16_t initial[4] = {572,540,1,0};
    static uint8_t body[BULK_BODY_MAX];
    char names[PFS_BULK_LIMIT][PFS_NAME_MAX];
    unsigned total = 0;
    body[total++] = PFS_BULK_LIMIT; body[total++] = parent_len;
    memcpy(body + total, parent, parent_len); total += parent_len;
    for (unsigned i = 0; i < PFS_BULK_LIMIT; ++i) {
        memset(names[i], 'q', sizeof(names[i])-1); names[i][0] = 'a'+i; names[i][sizeof(names[i])-1] = 0;
        body[total++] = sizeof(names[i])-1; body[total++] = 572&255; body[total++] = 572>>8;
        memcpy(body+total, names[i], sizeof(names[i])-1); total += sizeof(names[i])-1;
        memcpy(body+total, new_data+i, 572); total += 572;
    }
    REQUIRE(!mbedtls_sha256_ret(body,total,body+total,0)); total += 32;
    const size_t capacities[] = {16,20,128,243};
    unsigned cases = 0, successful = 0, acks = 0;
    for (unsigned mtu = 0; mtu < 4; ++mtu) for (unsigned scenario = 0; scenario < 19; ++scenario) {
        fresh(initial); if (scenario != 18) REQUIRE(!driver()->remove_file(paths[3]+2));
        REQUIRE(!driver()->create_dir(parent));
        if (staged && scenario == 18) {
            char existing[PFS_PATH_MAX]; snprintf(existing,sizeof(existing),"%s/%s",parent,names[0]);
            REQUIRE(driver()->write_file_data(existing,old_data,3)==3);
        }
        const size_t before = live;
        const uint64_t revision = vfs_packed_revision();
        const uint32_t id = 0x69001234;
        payload_capacity = capacities[mtu];
        window_queue_mode = true;
        ble_work_set_handlers(window_rx,window_tx); ble_work_connected(); ble_work_process(window_cleanup);
        REQUIRE(ble_work_rx_credits() == 2);
        df_frame_t cap = {.cmd=cap_cmd};
        window_send(&cap);
        REQUIRE(reply_count == 1 && !replies[0].status && replies[0].length == 24);
        REQUIRE(!memcmp(replies[0].data,staged?"PXSW":"PXBW",4) && replies[0].data[4] == 1);
        REQUIRE(replies[0].data[5] == PFS_BULK_LIMIT && replies[0].data[6] == 2 && replies[0].data[7] == (staged?2:1));
        REQUIRE(window_u16(replies[0].data+8) == 572 && window_u16(replies[0].data+10) == BULK_BODY_MAX);
        REQUIRE(window_u16(replies[0].data+12) == payload_capacity-7 && !window_u16(replies[0].data+14));
        REQUIRE(window_u64(replies[0].data+16) == revision);
        df_frame_t f = {.cmd=create_cmd,.length=15};
        memcpy(f.data+1,&id,4); memcpy(f.data+5,&revision,8);
        f.data[13]=total&255; f.data[14]=total>>8;
        if (scenario == 3) f.data[5] ^= 1;
        if (scenario == 9) tx_fail_at = 2;
        if (scenario == 12) fail_at = alloc_calls + 1;
        if (scenario == 16) f.chunk = 1;
        if (scenario == 11) {
            window_enqueue(&f);
            df_frame_t early = f; early.data[0] = 1; early.length = 8;
            window_enqueue(&early); ble_work_process(window_cleanup);
        } else if (scenario == 13 || scenario == 17) {
            window_enqueue(&f); REQUIRE(ble_work_tx_ready());
            if (scenario == 13) REQUIRE(ble_work_tx_ready());
            ble_work_process(window_cleanup);
        } else window_send(&f);
        fail_at = 0;
        if (scenario == 3 || scenario == 9 || scenario == 11 || scenario == 12 || scenario == 13 || scenario == 16) {
            REQUIRE(!df_small_create_pending() && live == before && !timer_context);
            REQUIRE(vfs_packed_revision() == revision); ++cases; goto next;
        }
        REQUIRE(reply_count == 2 && !replies[1].status && replies[1].length == 10);
        REQUIRE(replies[1].data[0] == 3 && replies[1].data[1] == (scenario == 17 ? 1 : 2));
        REQUIRE(!memcmp(replies[1].data+2,&id,4) && !window_u16(replies[1].data+6));
        REQUIRE(window_u16(replies[1].data+8) == total);
        uint16_t offset = 0;
        while (offset < total) {
            unsigned credits = replies[reply_count-1].data[1];
            REQUIRE(credits >= 1 && credits <= 2);
            unsigned sent_before = reply_count;
            for (unsigned i = 0; i < credits && offset < total; ++i) {
                unsigned take = total-offset < payload_capacity-7 ? total-offset : payload_capacity-7;
                f.data[0]=1; f.length=7+take;
                f.data[5]=offset&255; f.data[6]=offset>>8;
                memcpy(f.data+7,body+offset,take);
                if (scenario == 1 && !offset) f.data[5] = 1;
                if (scenario == 2 && offset+take == total) f.data[7+take-1] ^= 1;
                if (scenario == 15 && !offset) f.data[7] = PFS_BULK_LIMIT+1;
                window_enqueue(&f); offset += take;
                if (scenario == 1) break;
            }
            ble_work_process(window_cleanup);
            if (scenario == 1) {
                REQUIRE(replies[reply_count-1].status && live == before && !df_small_create_pending());
                ++cases; goto next;
            }
            REQUIRE(reply_count == sent_before+1 && replies[reply_count-1].data[0] == 3);
            REQUIRE(window_u16(replies[reply_count-1].data+6) == offset);
            REQUIRE(window_u16(replies[reply_count-1].data+8) == total);
            REQUIRE((offset == total) == (replies[reply_count-1].data[1] == 0));
            ++acks;
            if (scenario >= 4 && scenario <= 7) {
                if (scenario == 4) { ble_work_disconnected(); ble_work_process(window_cleanup); }
                if (scenario == 5) { timer_callback(timer_context); REQUIRE(!df_small_create_pending()); }
                if (scenario == 6) { df_frame_t other={.cmd=0x7f}; window_send(&other); }
                if (scenario == 7) { f.data[0]=2; f.length=5; window_send(&f); }
                REQUIRE(!df_small_create_pending() && live == before && !timer_context);
                REQUIRE(vfs_packed_revision() == revision); ++cases; goto next;
            }
            if (scenario == 14) {
                f.cmd=DF_PROTO_CMD_VFS_GUARD_CREATE; f.data[0]=1; f.length=8; window_send(&f);
                REQUIRE(replies[reply_count-1].status && !df_small_create_pending() && live == before);
                ++cases; goto next;
            }
        }
        nor_reset_observation(&media);
        if (scenario == 8) { f.data[0]=1; f.length=8; }
        else { f.data[0]=2; f.length=5; }
        if (scenario == 10) tx_fail_at=reply_count+1;
        window_send(&f);
        REQUIRE(!df_small_create_pending() && live == before && !timer_context);
        if (scenario == 2 || scenario == 8 || scenario == 15 || (staged && scenario == 18)) {
            REQUIRE(replies[reply_count-1].status && vfs_packed_revision() == revision);
            REQUIRE(!media.stats.programs && !media.stats.erases);
        } else if (scenario == 18) {
            df_frame_t *last=&replies[reply_count-1];
            REQUIRE(!last->status && last->length == 14 && last->data[0] == BULK_DEFERRED);
            REQUIRE(window_u64(last->data+6) == revision && vfs_packed_revision() == revision);
            REQUIRE(!media.stats.programs && !media.stats.erases);
        } else {
            df_frame_t *last=&replies[reply_count-1];
            if (last->status || last->length != 14 || last->data[0] != BULK_COMMITTED)
                fprintf(stderr,"window scenario %u mtu %zu: status %u length %u state %u revision %llu expected %llu\n",scenario,payload_capacity,last->status,last->length,last->data[0],(unsigned long long)vfs_packed_revision(),(unsigned long long)revision);
            REQUIRE(!last->status && last->length == 14 && last->data[0] == BULK_COMMITTED);
            REQUIRE(last->data[1] == PFS_BULK_LIMIT && !memcmp(last->data+2,&id,4));
            REQUIRE(window_u64(last->data+6) == revision+1 && vfs_packed_revision() == revision+1);
            REQUIRE(!pfs_unmount(store) && !pfs_mount(store));
            for (unsigned i = 0; i < PFS_BULK_LIMIT; ++i) {
                char path[PFS_PATH_MAX]; snprintf(path,sizeof(path),"%s/%s",parent,names[i]);
                uint8_t got[573]; REQUIRE(driver()->read_file_data(path,got,sizeof(got)) == 572);
                REQUIRE(!memcmp(got,new_data+i,572)); pfs_info_t info; REQUIRE(!pfs_stat(store,path,&info));
                for (unsigned j=0;j<128;++j) REQUIRE(info.meta[j] == 255);
            }
            ++successful;
        }
        ++cases;
next:
        ble_work_disconnected(); ble_work_process(window_cleanup); window_queue_mode=false;
        REQUIRE(!window_critical_depth && !df_small_create_pending());
    }
    printf("PASS %s1 %u actual queue/df_core/NOR cases, %u full eight-file commits, %u bounded credit replies, MTU16/20/128/243, lost ACK/receipt and aborts\n",staged?"PXSW":"PXBW",cases,successful,acks);
}

static void window_contract(void) {
    window_contract_mode(false);
#ifdef PIXL_STAGE_WINDOW_ENABLE
    window_contract_mode(true);
#endif
}
