/* Lab-only 8-file guard+publish contract; actual PFS1 + NOR fault fixture. */
#include "packed_fs.c"
#include "pfs_guard_new.h"
#include "packed_vfs_nor_de344.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static nor_fixture_t media;
static uint8_t saved[NOR_BYTES], scratch[NOR_BYTES], large[29000], contents[8][572], original_meta[128];
static char paths[8][32];
static pfs_small_item_t items[8];
static void *live[64];
static pfs_t *fs;
static uint32_t revision, slots;
static void *allocate(size_t n){for(unsigned i=0;i<64;i++)if(!live[i]){void *p=malloc(n);REQUIRE(p);return live[i]=p;}REQUIRE(0);return NULL;}
static void release(void*p){for(unsigned i=0;i<64;i++)if(live[i]==p){free(p);live[i]=NULL;return;}REQUIRE(0);}
static void start(const uint8_t*image){for(unsigned i=0;i<64;i++){free(live[i]);live[i]=NULL;}nor_init(&media);if(image)memcpy(media.disk,image,NOR_BYTES);fs=pfs_new(&media.config,allocate,release);REQUIRE(fs);if(image)REQUIRE(!pfs_mount(fs));}
static void reset(void){memcpy(scratch,media.disk,NOR_BYTES);start(scratch);}
static void verify_bytes(const char*p,const uint8_t*bytes,size_t length,const uint8_t*meta){pfs_info_t info;REQUIRE(!pfs_stat(fs,p,&info)&&info.type==PFS_FILE&&info.size==length&&!memcmp(info.meta,meta,128));pfs_file_t*f;REQUIRE(!pfs_open(fs,p,LFS_O_RDONLY,&f));uint8_t b[256];for(size_t off=0;off<length;){size_t n=length-off<sizeof(b)?length-off:sizeof(b);REQUIRE(pfs_read(f,b,n)==(lfs_ssize_t)n&&!memcmp(b,bytes+off,n));off+=n;}REQUIRE(pfs_read(f,b,1)==0&&!pfs_close(f));}
static void verify(bool committed){REQUIRE(pfs_generation(fs)==revision+(unsigned)committed);REQUIRE(fs->current.count==slots+(unsigned)committed);verify_bytes("/P/old.bin",large,sizeof(large),original_meta);uint8_t raw[128];memset(raw,255,sizeof(raw));for(unsigned i=0;i<8;i++){if(committed)verify_bytes(paths[i],contents[i],sizeof(contents[i]),raw);else{pfs_info_t info;REQUIRE(pfs_stat(fs,paths[i],&info)==LFS_ERR_NOENT);}}}
static int group(void){int r=pfs_guard_read_result(fs,pfs_guard_new_files(fs,items,8));return r?r:pfs_create_small_group(fs,revision,items,8);}
static void cut(unsigned kind,unsigned at){jmp_buf j;if(!setjmp(j)){nor_arm(&media,(enum nor_fault_mode)kind,at,&j);(void)group();}REQUIRE(media.fault_triggered);}
int main(void){REQUIRE(PFS_BULK_LIMIT==8);for(unsigned i=0;i<sizeof(large);i++)large[i]=(uint8_t)(i*19+3);for(unsigned i=0;i<128;i++)original_meta[i]=(uint8_t)i;for(unsigned j=0;j<8;j++){snprintf(paths[j],sizeof(paths[j]),"/P/new%u.bin",j);for(unsigned i=0;i<572;i++)contents[j][i]=(uint8_t)(i*13+j*31);items[j]=(pfs_small_item_t){paths[j],contents[j],572};}start(NULL);const uint8_t binding[32]={0x29};REQUIRE(!pfs_format(fs)&&!pfs_bind_import(fs,binding)&&!pfs_finish_import(fs));REQUIRE(!pfs_mkdir(fs,"/P")&&pfs_replace(fs,"/P/old.bin",large,sizeof(large),original_meta)==sizeof(large));revision=pfs_generation(fs);slots=fs->current.count;memcpy(saved,media.disk,NOR_BYTES);start(saved);nor_reset_observation(&media);REQUIRE(!group());unsigned events=media.stats.event_count;REQUIRE(events>0&&events<1000);REQUIRE(fs->current.count==slots+1);reset();verify(true);unsigned old=0,new=0;for(unsigned k=NOR_CUT_AFTER;k<=NOR_RETURN_IO_BEFORE;k++)for(unsigned n=1;n<=events;n++){start(saved);cut(k,n);reset();bool committed=pfs_generation(fs)==revision+1;verify(committed);if(committed)new++;else{old++;REQUIRE(!group());reset();verify(true);}}
/* Group collision/read-only/oversize/preexisting case, all fail before writes. */
start(saved);pfs_small_item_t temp=items[7];items[7].path="/P/NEW0.BIN";nor_reset_observation(&media);REQUIRE(group()==PFS_GUARD_COLLISION&&!memcmp(media.disk,saved,NOR_BYTES));items[7]=temp;
items[7].path="/P/old.bin";REQUIRE(group()==PFS_GUARD_COLLISION&&!memcmp(media.disk,saved,NOR_BYTES));items[7]=temp;
items[7].size=573;REQUIRE(group()==PFS_GUARD_INVALID&&!memcmp(media.disk,saved,NOR_BYTES));items[7]=temp;
uint8_t readonly[128]={2,2,4};REQUIRE(!pfs_setattr(fs,"/P",readonly));memcpy(scratch,media.disk,NOR_BYTES);nor_reset_observation(&media);REQUIRE(group()==PFS_GUARD_DENIED&&!memcmp(scratch,media.disk,NOR_BYTES));
REQUIRE(!pfs_destroy(fs));for(unsigned i=0;i<64;i++)REQUIRE(!live[i]);printf("{\"eightFiles\":8,\"crossedShardBoundary\":true,\"events\":%u,\"old\":%u,\"committed\":%u,\"interruptionCases\":%u,\"logicalDenials\":4}\n",events,old,new,old+new);return 0;}
