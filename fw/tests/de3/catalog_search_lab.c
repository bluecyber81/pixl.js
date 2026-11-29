/* Compare actual catalogue implementation across raw/packed and old/new
 * search. Synthetic requests only; no device or private tag data. */
#include <assert.h>
#include <stdio.h>
#include <string.h>
#include <stdint.h>
#include "db_header.h"
#include "amiidb_api_db.h"
#include "i18n/language.h"
static Language language=LANGUAGE_EN_US;
static bool chinese=false;
Language getLanguage(void){return language;}
bool isChineseLanguage(void){return chinese;}
static uint64_t hash=1469598103934665603ULL;
static void add(uint32_t x){for(unsigned i=0;i<4;i++){hash^=(uint8_t)(x>>(8*i));hash*=1099511628211ULL;}}
static void bytes(const char*s){while(*s){hash^=(unsigned char)*s++;hash*=1099511628211ULL;} add(0);}
static unsigned windows=0;
static void window(const char *q, uint8_t game,uint32_t offset,uint16_t limit){
    struct {uint64_t a;const db_amiibo_t* items[AMIIDB_RESULT_PAGE_SIZE];uint64_t z;} p={.a=0x123456789abcdef0ULL,.z=0xabcdef0123456789ULL};
    uint16_t total=65535;
    int32_t n=amiidb_api_db_search_window(q,game,offset,limit,p.items,&total);
    assert(p.a==0x123456789abcdef0ULL && p.z==0xabcdef0123456789ULL);
    assert(n>=0 && n<=limit && total<=amiibo_list_size);
    add((uint32_t)n);add(total);
    for(int j=0;j<n;j++){add(p.items[j]->head);add(p.items[j]->tail);}
    windows++;
}
int main(void){
    const char *queries[]={"","mArIo","Link","塞尔达","卡","Junger Link","Toad","notpresent123","0000000000000002"};
    assert(amiibo_list_size==956);
    for(unsigned game=0;game<256;game++) for(unsigned i=0;i<sizeof(queries)/sizeof(*queries);i++){
        window(queries[i],game,0,24);window(queries[i],game,17,5);window(queries[i],game,0,0);
    }
    for(size_t i=0;i<amiibo_list_size;i++){
        const db_amiibo_t *a=&amiibo_list[i]; char id[17];
        snprintf(id,sizeof(id),"%08x%08x",a->head,a->tail);
        window(id,0,0,1);window(id,(uint8_t)(i%256),0,1);
        assert(get_amiibo_by_id(a->head,a->tail)==a);
        for(unsigned mode=0;mode<3;mode++){
            chinese=mode==2;language=mode==1?LANGUAGE_DE_DE:LANGUAGE_EN_US;
            bytes(get_amiibo_display_name(a));
        }
    }
    for(uint32_t offset=0;offset<960;offset+=24)window("",0,offset,24);
#ifdef PIXL_CATALOG_COMPRESSED
    /* Explicit buffer bounds and independent outputs, even on decode error. */
    char a[DB_CATALOG_NAME_CAPACITY],b[DB_CATALOG_NAME_CAPACITY];
    const char *one=db_catalog_decode(db_amiibo_name_pool,DB_AMIIBO_NAME_POOL_SIZE,amiibo_list[0].name_en_offset,a,sizeof(a));
    const char *two=db_catalog_decode(db_amiibo_name_pool,DB_AMIIBO_NAME_POOL_SIZE,amiibo_list[1].name_en_offset,b,sizeof(b));
    assert(one==a&&two==b&&!strcmp(one,two));
    struct {char a;char out[2];char z;} guarded={.a=42,.z=43};
    assert(!*db_catalog_decode("too long",9,0,guarded.out,sizeof(guarded.out)) && guarded.a==42 && guarded.z==43);
    assert(!*db_catalog_decode("x",1,0,guarded.out,sizeof(guarded.out)));
    assert(!*db_catalog_decode(NULL,0,0,guarded.out,sizeof(guarded.out)));
    assert(!*db_catalog_decode("\0",1,1,guarded.out,sizeof(guarded.out)));
    assert(!*db_catalog_decode("\001",1,0,guarded.out,sizeof(guarded.out)));
    assert(!*db_catalog_decode("x",1,0,NULL,0));
#endif
    printf("windows=%u hash=%016llx\n",windows,(unsigned long long)hash);
}
