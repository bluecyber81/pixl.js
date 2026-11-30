"""Compare compact UID commit to the App697 full-tag reference with actual
production data mapping. Synthetic deterministic crypto/RNG, no device."""
import re
import subprocess
import tempfile
from pathlib import Path
from test_amiibo_salt_rng_review2 import actual, HERE
FW=HERE.parents[1]
SRC=FW/'application/src'

REFERENCE="ret_code_t baseline_rand(ntag_t *ntag) {\n    ret_code_t err_code;\n    ntag_t *ntag_current = ntag;\n\n    ntag_t ntag_new;\n\n    memcpy(&ntag_new, ntag_current, sizeof(ntag_t));\n\n    if (!is_valid_amiibo_ntag(ntag_current)) {\n        return NRF_ERROR_INVALID_DATA;\n    }\n\n    if (!amiibo_helper_is_key_loaded()) {\n        return NRF_ERROR_INVALID_DATA;\n    }\n\n    err_code = ntag_store_uuid_rand(&ntag_new);\n    if (err_code != NRF_SUCCESS) {\n        return err_code;\n    }\n    \n    // sign new\n    err_code = amiibo_helper_sign_new_ntag(ntag_current, &ntag_new);\n    if (err_code == NRF_SUCCESS) {\n        memcpy(ntag, &ntag_new, sizeof(ntag_t));\n    }\n    return err_code;\n}\n\nret_code_t baseline_set(ntag_t *ntag, uint8_t *uuid) {\n    ret_code_t err_code;\n    ntag_t *ntag_current = ntag;\n    ntag_t ntag_new;\n\n    memcpy(&ntag_new, ntag_current, sizeof(ntag_t));\n\n    if (!is_valid_amiibo_ntag(ntag_current)) {\n        return NRF_ERROR_INVALID_DATA;\n    }\n\n    if (!amiibo_helper_is_key_loaded()) {\n        return NRF_ERROR_INVALID_DATA;\n    }\n\n    ntag_store_set_uuid(&ntag_new, uuid);\n\n    // sign new\n    err_code = amiibo_helper_sign_new_ntag(ntag_current, &ntag_new);\n    if (err_code == NRF_SUCCESS) {\n        memcpy(ntag, &ntag_new, sizeof(ntag_t));\n    }\n    return err_code;\n}\n\n"

def main():
    helper=(SRC/'amiibo_helper.c').read_text()
    store=(SRC/'ntag/ntag_store.c').read_text()
    amiibo=(FW/'components/amiitool/src/amiibo.c').read_text()
    constants='\n'.join(l for l in helper.splitlines() if l.startswith('#define '))
    constants+='\n'+'\n'.join(re.findall(r'static const uint8_t .*?\};',helper,re.S))
    functions='\n'.join(actual(store,n) for n in ('ntag_store_set_uuid','ntag_store_get_uuid','ntag_store_uuid_rand'))
    functions+='\n'+'\n'.join(actual(amiibo,n) for n in ('nfc3d_amiibo_tag_to_internal','nfc3d_amiibo_internal_to_tag'))
    functions+='\n'+actual(helper,'to_little_endian_int32')+'\n'+actual(helper,'is_valid_amiibo_ntag')
    functions+='\n'+'\n'.join(actual(helper,n) for n in ('amiibo_helper_get_uuid','amiibo_helper_replace_uuid','amiibo_helper_replace_password','amiibo_helper_set_defaults','amiibo_helper_is_key_loaded','amiibo_helper_sign_new_ntag','amiibo_helper_rewrite_uid','amiibo_helper_rand_amiibo_uuid','amiibo_helper_set_amiibo_uuid'))
    source=r'''
#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <setjmp.h>
#include "ntag_def.h"
#define NRF_SUCCESS 0u
#define NRF_ERROR_INVALID_DATA 13u
#define NTAG215_SIZE 540
#define VERIFY_SUCCESS(c) do{if(c)return c;}while(0)
typedef unsigned ret_code_t;
typedef struct {int x;} db_amiibo_t;
static bool amiibo_keys_loaded,crypto_ok;
static unsigned random_calls,fail_random,pack_fault;
static int amiibo_keys;
static uint32_t seed;
static jmp_buf fatal;
static const db_amiibo_t*get_amiibo_by_id(uint32_t h,uint32_t t){static db_amiibo_t row; (void)h;(void)t;return &row;}
static uint32_t next(void){seed=seed*1664525u+1013904223u;return seed;}
static ret_code_t utils_rand_bytes(uint8_t*out,uint8_t n){++random_calls;for(unsigned i=0;i<n;++i)out[i]=(uint8_t)(next()>>24);return random_calls==fail_random?19:0;}
void nfc3d_amiibo_tag_to_internal(const uint8_t*,uint8_t*,bool);
void nfc3d_amiibo_internal_to_tag(const uint8_t*,uint8_t*,bool);
static bool nfc3d_amiibo_unpack(const void*k,const uint8_t*in,uint8_t*out,bool v3){(void)k;memset(out,0,NTAG215_SIZE);nfc3d_amiibo_tag_to_internal(in,out,v3);return crypto_ok;}
static ret_code_t nfc3d_amiibo_pack(const void*k,const uint8_t*in,uint8_t*out,bool v3){(void)k;
 if(pack_fault==1)longjmp(fatal,1);
 nfc3d_amiibo_internal_to_tag(in,out,v3);
 if(pack_fault==2)longjmp(fatal,1);
 return NRF_SUCCESS;
}
'''
    source+='\n'+constants+'\n'+functions+'\n'+REFERENCE+r'''
static unsigned exercise(ntag_t*t,bool old,bool manual,uint8_t*uid,unsigned scenario,uint32_t initial){
 seed=initial;random_calls=0;fail_random=scenario==1?1:scenario==2?2:0;
 crypto_ok=scenario!=3;amiibo_keys_loaded=scenario!=4;
 pack_fault=scenario==5?1:scenario==6?2:0;
 if(setjmp(fatal))return 99;
 return old?(manual?baseline_set(t,uid):baseline_rand(t)):(manual?amiibo_helper_set_amiibo_uuid(t,uid):amiibo_helper_rand_amiibo_uuid(t));
}
int main(void){
 unsigned checked=0;
 for(unsigned i=1;i<=2000;i++){
   for(unsigned v3=0;v3<2;v3++)for(unsigned manual=0;manual<2;manual++)for(unsigned scenario=0;scenario<7;scenario++){
     if(manual&&scenario==2)continue;
     ntag_t before,a,b;seed=i;for(unsigned j=0;j<sizeof(before);j++)((uint8_t*)&before)[j]=(uint8_t)(next()>>24);
     before.type=v3?NTAG_I2C_PLUS_2K:NTAG_215;before.read_only=(i&1)!=0;before.data[0]=4;
     a=b=before;
     uint8_t uid[7];for(unsigned j=0;j<7;j++)uid[j]=(uint8_t)(next()>>24);
     /* Test manual UID pointing inside the caller buffer as well. */
     uint8_t*ua=(i&1)?uid:a.data+100;uint8_t*ub=(i&1)?uid:b.data+100;
     unsigned rc1=exercise(&a,true,manual,ua,scenario,i),rc2=exercise(&b,false,manual,ub,scenario,i);
     assert(rc1==rc2&&!memcmp(&a,&b,sizeof(a)));
     if(rc1)assert(!memcmp(&before,&b,sizeof(b)));
     assert(!memcmp(before.data+(v3?0x248:0x208),b.data+(v3?0x248:0x208),sizeof(b.data)-(v3?0x248:0x208)));
     assert(!memcmp(before.notes,b.notes,sizeof(b.notes))&&before.type==b.type&&before.read_only==b.read_only);
     checked++;
   }
 }
 assert(amiibo_helper_rand_amiibo_uuid(NULL)==NRF_ERROR_INVALID_DATA);
 ntag_t invalid={0};invalid.type=(ntag_type_t)9;
 assert(amiibo_helper_rand_amiibo_uuid(&invalid)==NRF_ERROR_INVALID_DATA);
 assert(amiibo_helper_set_amiibo_uuid(&invalid,NULL)==NRF_ERROR_INVALID_DATA);
 fprintf(stderr,"PASS %u actual helper / exact mapping cases: full tag equality, alias UID, RNG1/RNG2, invalid crypto/key and modeled fatal interruption; no real cryptographic execution\n",checked);
 return 0;
}
'''
    with tempfile.TemporaryDirectory() as temp:
        p=Path(temp); (p/'test.c').write_text(source)
        subprocess.run(['gcc','-std=c11','-DBOARD_LCD=1','-O1','-g','-Wall','-Wextra','-Werror','-Wno-pointer-sign','-Wno-unused-function','-Wno-unused-const-variable','-fsanitize=address,undefined','-fno-sanitize-recover=all','-no-pie','-I'+str(SRC/'ntag'),str(p/'test.c'),'-o',str(p/'test')],check=True)
        subprocess.run([str(p/'test')],check=True,stdout=subprocess.DEVNULL)
if __name__=='__main__':main()
