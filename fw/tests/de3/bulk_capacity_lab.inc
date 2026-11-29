#include "bulk_wire.h"
/* Exercise the actual dispatcher, allocation, hash, ACL and PFS commit for
 * the selected source profile. The ordinary build still advertises four. */
static void group_buffer_lab(void) {
    static uint8_t payload[BULK_BODY_MAX];
    const uint16_t sizes[4]={540,540,540,540};
    const char parent[]="/longdir1234567";
    _Static_assert(sizeof(parent) + PFS_NAME_MAX <= PFS_PATH_MAX, "long group fixture fits including terminator");
    const unsigned count=PFS_BULK_LIMIT;
    unsigned n=0;
    char names[PFS_BULK_LIMIT][PFS_NAME_MAX];
    payload[n++]=(uint8_t)count;payload[n++]=strlen(parent);
    memcpy(payload+n,parent,strlen(parent));n+=strlen(parent);
    for(unsigned i=0;i<count;i++){
        memset(names[i], 'q', PFS_NAME_MAX-1);names[i][0]=(char)('a'+i);names[i][PFS_NAME_MAX-1]=0;
        payload[n++]=PFS_NAME_MAX-1;payload[n++]=572&255;payload[n++]=572>>8;
        memcpy(payload+n,names[i],PFS_NAME_MAX-1);n+=PFS_NAME_MAX-1;
        memcpy(payload+n,new_data+i,572);n+=572;
    }
    REQUIRE(!mbedtls_sha256_ret(payload,n,payload+n,0));n+=32;
    REQUIRE(n<=BULK_BODY_MAX);
    for(unsigned what=0;what<7;what++){
        fresh(sizes);REQUIRE(!driver()->remove_file(paths[3]+2));REQUIRE(!driver()->create_dir(parent));
        if(what==5){char conflict[PFS_PATH_MAX];memcpy(conflict,parent,sizeof(parent)-1);conflict[sizeof(parent)-1]='/';memcpy(conflict+sizeof(parent),names[count-1],PFS_NAME_MAX);REQUIRE(driver()->write_file_data(conflict,old_data,1)==1);}
        const uint64_t revision=vfs_packed_revision();
        const uint32_t id=0x2900;
        df_frame_t f={.cmd=DF_PROTO_CMD_VFS_GUARD_CREATE,.length=15};
        memcpy(f.data+1,&id,4);memcpy(f.data+5,&revision,8);
        uint16_t total=what==1?(uint16_t)(BULK_BODY_MAX+1):what==2?35:(uint16_t)n;
        memcpy(f.data+13,&total,2);reply_count=0;size_t before=live;unsigned alloc_before=alloc_calls;
        if(what==3)fail_at=alloc_calls+1;
        send_request(&f);fail_at=0;
        if(what>=1 && what<=3){REQUIRE(reply_count==1 && replies[0].status && !df_small_create_pending() && live==before && !timer_context);if(what<=2)REQUIRE(alloc_calls==alloc_before);continue;}
        REQUIRE(!reply_count && df_small_create_pending() && live-before==sizeof(bulk_rx_t)+n);
        f.data[0]=1;
        for(uint16_t off=0;off<n;){
            uint16_t take=(uint16_t)(n-off>236?236:n-off);f.length=(uint8_t)(7+take);
            uint16_t wireoff=what==4 && off==0?1:off;memcpy(f.data+5,&wireoff,2);memcpy(f.data+7,payload+off,take);
            if(what==6 && off+take==n)f.data[7+take-1]^=1;
            send_request(&f);off+=take;
            if(what==4){REQUIRE(reply_count==1 && replies[0].status && !df_small_create_pending() && live==before);break;}
            REQUIRE(!reply_count);
        }
        if(what==4)continue;
        nor_reset_observation(&media);f.data[0]=2;f.length=5;send_request(&f);
        REQUIRE(reply_count==1 && live==before && !df_small_create_pending() && !timer_context);
        REQUIRE((replies[0].status==0)==(what==0));
        if(what!=0){REQUIRE(vfs_packed_revision()==revision && !media.stats.programs && !media.stats.erases);continue;}
        REQUIRE(replies[0].data[1]==count && vfs_packed_revision()==revision+1);
        REQUIRE(!pfs_unmount(store) && !pfs_mount(store));
        for(unsigned i=0;i<count;i++){
            char path[PFS_PATH_MAX];memcpy(path,parent,sizeof(parent)-1);path[sizeof(parent)-1]='/';memcpy(path+sizeof(parent),names[i],PFS_NAME_MAX);
            uint8_t got[573];REQUIRE(driver()->read_file_data(path,got,sizeof(got))==572 && !memcmp(got,new_data+i,572));
            pfs_info_t info;REQUIRE(!pfs_stat(store,path,&info));for(unsigned j=0;j<PFS_META_SIZE;j++)REQUIRE(info.meta[j]==255);
        }
    }
    printf("PASS exact group allocation %u files, %u body bytes, %zu total requested, seven dispatcher cases, remount + raw128\n",count,n,sizeof(bulk_rx_t)+n);
}
