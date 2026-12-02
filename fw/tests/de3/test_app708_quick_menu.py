"""LCD quick menu: actual settings migration/policy and actual launcher ownership."""
import ast
import os
from pathlib import Path
import re
import subprocess
import tempfile
import unittest

FW = Path(__file__).resolve().parents[2]
SRC = FW/'application/src'


def function(source, name):
    match=re.search(r'^(?:static )?[\w *]+\b'+name+r'\([^;]*?\)\s*\{',source,re.M)
    start=match.start();end=source.index('{',start)+1;depth=1
    while depth:
        depth+=(source[end]=='{')-(source[end]=='}');end+=1
    return source[start:end]


class QuickMenuTests(unittest.TestCase):
    def run_c(self, code, headers=None):
        with tempfile.TemporaryDirectory(prefix='app708-quick-') as name:
            folder=Path(name)
            for path,body in (headers or {}).items():
                dest=folder/path;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_text(body)
            source=folder/'test.c';source.write_text(code)
            binary=folder/'test'
            command=['gcc','-std=c11','-O1','-g','-fshort-enums','-Wall','-Wextra','-Werror',
                     '-Wno-unused-parameter','-Wno-unused-function','-Wno-sign-compare','-DBOARD_LCD',
                     '-I',str(folder),'-I',str(SRC),'-I',str(SRC/'mod/vfs'),'-I',str(SRC/'mod/ble')]
            if os.environ.get('PIXL_SANITIZE')=='1':
                command+=['-fsanitize=address,undefined','-fno-sanitize-recover=all','-fno-omit-frame-pointer','-no-pie']
            built=subprocess.run(command+[str(source),'-o',str(binary)],capture_output=True,text=True)
            self.assertEqual(built.returncode,0,built.stdout+built.stderr)
            ran=subprocess.run([binary],capture_output=True,text=True)
            self.assertEqual(ran.returncode,0,ran.stdout+ran.stderr)
            print(ran.stdout.strip())

    def test_actual_configuration_scene_and_failed_save_keep_pending_scope(self):
        original=(FW/'tests/de2/test_settings.py').read_text()
        tree=ast.parse(original)
        headers=next(ast.literal_eval(n.value) for n in ast.walk(tree) if isinstance(n,ast.Assign)
                     and any(isinstance(t,ast.Name) and t.id=='stubs' for t in n.targets))
        fixture=original.split("    program = r'''",1)[1].split('int main(void) {',1)[0].replace('SOURCE_FILE',str(SRC/'mod/settings.c'))
        scene=(SRC/'app/settings/scene/settings_scene_app_management.c').read_text()
        actual='\n'.join(function(scene,name) for name in ('settings_scene_app_management_list_view_on_selected',
            'settings_scene_app_management_reload','settings_scene_app_management_on_enter',
            'settings_scene_app_management_on_exit','settings_scene_quick_menu_on_enter','settings_scene_quick_menu_on_exit'))
        self.run_c(fixture+r'''
#define LCD_SCREEN 1
#define MINI_APP_ID_SETTINGS 7
#define ICON_BACK 99
#define SETTINGS_VIEW_ID_MAIN 1
#define MUI_LIST_VIEW_EVENT_SELECTED 0
#define _T(x) #x
typedef struct {unsigned id,icon,name_i18n_key;bool sys;} mini_app_t;
typedef unsigned mui_list_view_event_t;
typedef struct {void *user_data;} mui_list_view_t;
typedef struct {unsigned icon;void *user_data;} mui_list_item_t;
typedef struct {bool valid;} snapshot_t;
typedef struct {mui_list_view_t*p_list_view;void*p_scene_dispatcher,*p_view_dispatcher,*p_toast_view;
 bool quick_menu_config;uint16_t changed_apps;uint32_t changed_fields;snapshot_t storage_snapshot;} app_settings_t;
static mini_app_t apps[]={{2,2,2,0},{3,3,3,0},{6,6,6,0},{7,7,7,0},{10,10,10,0},{11,11,11,0}};
static unsigned rows,backs,toasts;static const char*toast;
static unsigned mini_app_registry_get_app_num(void){return 6;}
static const mini_app_t *mini_app_registry_find_by_index(unsigned i){return &apps[i];}
static unsigned mui_list_view_get_scroll_offset(mui_list_view_t*v){return 0;}
static unsigned mui_list_view_get_focus(mui_list_view_t*v){return 0;}
static void mui_list_view_clear_items(mui_list_view_t*v){rows=0;}
static const char*getLangString(unsigned k){return "App";}
static void mui_list_view_add_item_ext(mui_list_view_t*v,unsigned icon,const char*t,const char*s,void*u){assert(t&&s);rows++;}
static void mui_list_view_add_item(mui_list_view_t*v,unsigned icon,const char*t,void*u){assert(icon==ICON_BACK&&t);rows++;}
static void mui_list_view_set_focus(mui_list_view_t*v,unsigned i){}
static void mui_list_view_set_scroll_offset(mui_list_view_t*v,unsigned i){}
static void mui_list_view_set_selected_cb(mui_list_view_t*v,void(*cb)(mui_list_view_event_t,mui_list_view_t*,mui_list_item_t*)){assert(cb);}
static void mui_view_dispatcher_switch_to_view(void*d,unsigned id){assert(id==1);}
static void mui_scene_dispatcher_previous_scene(void*d){backs++;}
static void mui_toast_view_show(void*d,const char*t){toasts++;toast=t;}
static void settings_storage_snapshot_invalidate(snapshot_t*s){s->valid=false;}
static void settings_scene_app_management_reload(void *user_data);
'''+actual+r'''
int main(void){
 reset();assert(settings_init()==0);m_settings_data.app_enable_bits=0;
 mui_list_view_t list;app_settings_t app={.p_list_view=&list};list.user_data=&app;
 settings_checkpoint_t entry;settings_checkpoint(&entry);
 settings_scene_quick_menu_on_enter(&app);assert(app.quick_menu_config&&rows==7);
 mui_list_item_t item={2,(void*)2};uint16_t before=m_settings_data.quick_app_bits;
 settings_scene_app_management_list_view_on_selected(0,&list,&item);
 assert(toasts==1&&!strcmp(toast,"APP_SET_QUICK_LIMIT")&&m_settings_data.quick_app_bits==before&&!app.changed_fields);
 item.user_data=(void*)3;
 settings_scene_app_management_list_view_on_selected(1,&list,&item);assert(m_settings_data.quick_app_bits==before&&!backs);
 settings_scene_app_management_list_view_on_selected(0,&list,&item);
 assert(m_settings_data.quick_app_bits==(before^8)&&!m_settings_data.app_enable_bits&&!app.changed_apps);
 assert(app.changed_fields==(SETTINGS_FIELD_MASK(quick_app_bits)|(SETTINGS_FIELD_MASK(quick_app_bits)<<1)));
 unsigned char original_file[64];memcpy(original_file,stored,64);write_result=VFS_ERR_NOSPC;
 settings_scene_quick_menu_on_exit(&app);
 assert(!app.quick_menu_config&&!rows&&toasts==2&&!strcmp(toast,"DE3_STORAGE_IO_ERROR"));
 assert(m_settings_data.quick_app_bits==(before^8)&&!memcmp(stored,original_file,64));
 settings_discard_fields(app.changed_fields,app.changed_apps,&entry);
 assert(m_settings_data.quick_app_bits==before&&!m_settings_data.app_enable_bits);
 settings_scene_app_management_on_enter(&app);assert(!app.quick_menu_config&&rows==6);
 puts("PASS actual quick configuration, independent visibility, 3-pin limit, scoped edits, long-center ignored and failed-save/discard behavior");
}
''',headers)

    def test_exact_v1_v2_v3_load_save_late_recovery_discard_and_readonly(self):
        original=(FW/'tests/de2/test_settings.py').read_text()
        tree=ast.parse(original)
        headers=next(ast.literal_eval(n.value) for n in ast.walk(tree) if isinstance(n,ast.Assign)
                     and any(isinstance(t,ast.Name) and t.id=='stubs' for t in n.targets))
        fixture=original.split("    program = r'''",1)[1].split('int main(void) {',1)[0]
        fixture=fixture.replace('SOURCE_FILE',str(SRC/'mod/settings.c'))
        fixture=fixture.replace('#define PIXL_RUNTIME_DIAGNOSTICS 1','#define PIXL_RUNTIME_DIAGNOSTICS 1\n#define VFS_PACKED_LFS_ENABLE 1')
        fixture+='''\nstatic bool protected_mode;
bool vfs_packed_read_only(void){return protected_mode;}
bool vfs_packed_recovery_required(void){return protected_mode;}
'''
        self.run_c(fixture+r'''
int main(void){
 _Static_assert(sizeof(settings_data_t)==28,"v3 size");
 _Static_assert(offsetof(settings_data_t,quick_app_bits)==26,"exact v2 prefix");
 for(unsigned length=24;length<=28;length+=2){
  reset();stored_size=length;write_result=28;
  memcpy(stored,&def_settings_data,28);
  stored[1]=120;stored[12]=1;stored[14]=LANGUAGE_EN_US;stored[23]=1;stored[24]=1;stored[25]=1;
  stored[26]=4;stored[27]=4;
  unsigned char before[64];memcpy(before,stored,64);
  assert(settings_init()==0&&!writes&&!memcmp(stored,before,64));
  assert(m_settings_data.sleep_timeout_sec==120&&m_settings_data.anim_enabled&&m_settings_data.language==LANGUAGE_EN_US);
  assert(m_settings_data.no_sleep_mode==(length!=24)&&m_settings_data.flip_display==(length!=24));
  assert(m_settings_data.quick_app_bits==(length==28?0x0404:SETTINGS_QUICK_DEFAULT_MASK));
  assert(settings_save()==0&&stored_size==28&&writes==(length<28));
  assert(settings_init()==0&&settings_save()==0&&writes==(length<28));
 }
 for(unsigned length=0;length<=40;++length){
  if(length==24||length==26||length==28)continue;
  reset();stored_size=length;write_result=28;
  assert(settings_init()!=0&&!writes);
  assert(settings_save()!=0&&!writes);
 }
 reset();stored_size=28;read_limit=26;write_result=28;
 assert(settings_init()!=0&&!writes&&settings_save()!=0&&!writes);
 reset();stored_size=26;read_limit=24;write_result=28;
 assert(settings_init()!=0&&!writes&&settings_save()!=0&&!writes);
 reset();write_result=28;assert(settings_init()==0);
 settings_data_t before=m_settings_data;
 for(unsigned id=0;id<65;++id){
  if(id<16&&(SETTINGS_QUICK_ALLOWED_MASK&(1u<<id)))continue;
  assert(!settings_toggle_quick_app(id)&&!memcmp(&before,&m_settings_data,sizeof(before)));
 }
 assert(!settings_toggle_quick_app(2)); /* fourth pin refused without mutation */
 assert(settings_toggle_quick_app(3)&&settings_toggle_quick_app(10));
 assert(m_settings_data.quick_app_bits==0x04c0&&m_settings_data.app_enable_bits==before.app_enable_bits);
 settings_checkpoint_t checkpoint;settings_checkpoint(&checkpoint);
 assert(settings_toggle_quick_app(10)&&settings_toggle_quick_app(11));
 SETTINGS_TOGGLE(qrcode_enabled);
 write_result=VFS_ERR_NOSPC;
 unsigned char original_file[64];memcpy(original_file,stored,64);
 assert(settings_save()!=0&&m_settings_data.quick_app_bits==0x08c0&&!memcmp(stored,original_file,64));
 settings_discard_fields(SETTINGS_FIELD_MASK(quick_app_bits)|(SETTINGS_FIELD_MASK(quick_app_bits)<<1),0,&checkpoint);
 assert(m_settings_data.quick_app_bits==0x04c0&&!m_settings_data.qrcode_enabled);
 write_result=28;assert(settings_save()==0&&settings_init()==0&&m_settings_data.quick_app_bits==0x04c0);
 reset();write_result=28;read_error=VFS_ERR_FAIL;assert(settings_init()!=0);
 assert(settings_toggle_quick_app(3)&&settings_toggle_quick_app(10));
 read_error=0;stored[1]=120;
 assert(settings_retry_load()==0&&!writes&&m_settings_data.quick_app_bits==0x04c0&&m_settings_data.sleep_timeout_sec==120);
 assert(settings_save()==0&&stored_size==28&&settings_init()==0&&m_settings_data.quick_app_bits==0x04c0);
 /* A pin choice owns the entire 16-bit value during a late v3 load. */
 for(unsigned discard=0;discard<2;discard++){
  reset();stored_size=28;write_result=28;memcpy(stored,&def_settings_data,28);
  stored[1]=120;stored[26]=4;stored[27]=12; /* valid pins 2,10,11 */
  read_error=VFS_ERR_FAIL;assert(settings_init()!=0&&m_settings_data.quick_app_bits==0x00c8);
  settings_checkpoint_t entry;settings_checkpoint(&entry);
  assert(settings_toggle_quick_app(3)&&m_settings_data.quick_app_bits==0x00c0);
  assert((edited_fields&(3u<<26))==(3u<<26));
  read_error=0;assert(settings_retry_load()==0&&!writes);
  assert(m_settings_data.quick_app_bits==0x00c0&&m_settings_data.sleep_timeout_sec==120);
  assert(stored[26]==4&&stored[27]==12); /* passive recovery never writes */
  if(discard){
   settings_discard_fields(3u<<26,0,&entry);
   assert(m_settings_data.quick_app_bits==0x0c04);
   assert(settings_save()==0&&!writes); /* recovered file remains the base */
  }else{
   assert(settings_save()==0&&writes==1&&stored[26]==0xc0&&stored[27]==0);
   assert(settings_init()==0&&m_settings_data.quick_app_bits==0x00c0);
  }
 }
 reset();stored_size=28;memcpy(stored,&def_settings_data,28);stored[26]=stored[27]=255;
 assert(settings_init()==0&&m_settings_data.quick_app_bits==SETTINGS_QUICK_DEFAULT_MASK);
 protected_mode=true;reset();write_result=28;memcpy(original_file,stored,64);
 assert(settings_init()!=0&&settings_toggle_quick_app(3));
 assert(settings_save()!=0&&settings_retry_load()!=0&&settings_reset()!=0&&!writes&&!memcmp(stored,original_file,64));
 puts("PASS 24/26/28-byte formats, exact stat/length, all invalid sizes, pin limits, failed save, scoped discard, late load and read-only policy");
}
''',headers)

    def test_actual_launcher_builds_complete_list_and_rejects_long_selection(self):
        desktop=(SRC/'app/desktop/app_desktop.c').read_text()
        actual='\n'.join(function(desktop,name) for name in ('app_desktop_launch','app_desktop_quick_selected','app_desktop_quick_open'))
        self.run_c(r'''
#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include <string.h>
#include <stdio.h>
#define SETTINGS_QUICK_ALLOWED_MASK 0x0cccu
#define MINI_APP_ID_SETTINGS 7
#define DESKTOP_VIEW_ID_MAIN 0
#define DESKTOP_VIEW_ID_QUICK 1
#define MUI_LIST_VIEW_EVENT_SELECTED 0
#define ICON_BACK 99
#define _T(x) #x
typedef struct {unsigned id,icon,name_i18n_key;bool sys;} mini_app_t;
typedef struct {void *user_data;} mui_list_item_t;
typedef unsigned mui_list_view_event_t;
typedef struct {void *user_data;} mui_list_view_t;
typedef struct {const mini_app_t *p_app;} mini_app_inst_t;
typedef struct {mini_app_inst_t *p_main_app_inst;} mini_app_launcher_t;
typedef struct {void *p_view_dispatcher;mui_list_view_t *p_quick_list;} app_desktop_t;
typedef struct {uint16_t quick_app_bits,app_enable_bits;} settings_data_t;
static settings_data_t config={0x00c8,0};
static mini_app_t registry[12];static mini_app_inst_t launched;static mini_app_launcher_t launcher={&launched};
static mui_list_view_t list;static mui_list_item_t items[4];
static unsigned failure,step,freed,shown,added,errors,runs,launch_id,contexts;
static void mui_input_context_changed(void){contexts++;}
static bool mui_menu_diag_select(unsigned id){(void)id;return false;}
static void mui_menu_diag_return(bool ok){(void)ok;assert(0);}
static mini_app_launcher_t *mini_app_launcher(void){return &launcher;}
static void mini_app_launcher_run(mini_app_launcher_t*l,unsigned id){assert(l==&launcher);runs++;launch_id=id;}
static mui_list_view_t *mui_list_view_create(void){return ++step==failure?NULL:&list;}
static void mui_list_view_free(mui_list_view_t*p){assert(p==&list);freed++;}
static const settings_data_t *settings_get_data(void){return &config;}
static unsigned mini_app_registry_get_app_num(void){return 12;}
static const mini_app_t *mini_app_registry_find_by_index(unsigned i){return &registry[i];}
static const char *getLangString(unsigned key){(void)key;return "App";}
static bool mui_list_view_try_add_item_ext(mui_list_view_t*p,unsigned icon,const char*t,const char*s,void*u){
 assert(p==&list&&t&&!s&&added<4);(void)icon;if(++step==failure)return false;items[added++].user_data=u;return true;
}
static void mui_list_view_set_selected_cb(mui_list_view_t*p,void(*cb)(mui_list_view_event_t,mui_list_view_t*,mui_list_item_t*)){assert(p==&list&&cb);}
static void *mui_list_view_get_view(mui_list_view_t*p){return p;}
static void mui_view_dispatcher_add_view(void*d,unsigned id,void*v){assert(d&&(id==1)&&v==&list&&added==4);}
static void mui_view_dispatcher_switch_to_view(void*d,unsigned id){assert(d);shown=id+1;}
static void *mui(void){return NULL;}
static void mui_show_memory_error(void*m){(void)m;errors++;}
'''+actual+r'''
int main(void){
 for(unsigned i=0;i<12;++i)registry[i]=(mini_app_t){i,i,i,i<2};
 for(failure=1;failure<=5;failure++){
  app_desktop_t desktop={(void*)1,NULL};step=freed=shown=added=errors=runs=contexts=0;
  app_desktop_quick_open(&desktop);
  assert(!desktop.p_quick_list&&!shown&&!runs&&!contexts&&errors==1&&freed==(failure!=1));
 }
 failure=0;step=freed=shown=added=errors=runs=contexts=0;app_desktop_t desktop={(void*)1,NULL};
 app_desktop_quick_open(&desktop);assert(desktop.p_quick_list==&list&&shown==2&&added==4&&!errors&&!freed&&contexts==1);
 assert(((mini_app_t*)items[0].user_data)->id==3&&((mini_app_t*)items[1].user_data)->id==6&&((mini_app_t*)items[2].user_data)->id==7&&!items[3].user_data);
 unsigned old_step=step;app_desktop_quick_open(&desktop);assert(step==old_step);
 app_desktop_quick_selected(1,&list,&items[0]);assert(!runs); /* global long-center unaffected */
 app_desktop_quick_selected(0,&list,&items[0]);assert(runs==1&&launch_id==3);
 app_desktop_quick_selected(0,&list,&items[3]);assert(shown==1&&runs==1&&contexts==3);
 puts("PASS complete list ownership, each allocation boundary, independent visibility, cached reopen, exact target, long-center ignored and Back");
}
''')


if __name__=='__main__':
    unittest.main()
