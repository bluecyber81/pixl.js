"""App703 call-site adapter for the unchanged LCD device-test assertions.

GCC12.2 LTO inlines the one-use settings_device_test_open into the actual main
menu callback. The adapter dispatches that production menu action (21); it
never reconstructs the open function or changes the historical assertions.
"""
import argparse,json
from pathlib import Path
import check_lcd_device_test_elf as original
from lcd_device_model import Model
class InlinedMenuModel(Model):
    def call(self,name,*args):
        if name=='settings_device_test_open' and name not in self.symbols:
            assert len(args)==1
            scratch=self.symbols['__HeapBase']+608
            self.write32(scratch+28,args[0]);self.write32(scratch+48+28,21)
            return super().call('settings_scene_main_list_view_on_selected',0,scratch,scratch+48)
        if name not in self.symbols:
            matches=[candidate for candidate in self.symbols if candidate.startswith(name+'.lto_priv.')]
            if len(matches)==1:name=matches[0]
        return super().call(name,*args)
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--frames',type=Path);a=p.parse_args()
    original.Model=InlinedMenuModel
    result=original.verify(a.directory,a.frames)
    result['callSiteAdapter']='settings_device_test_open inlined: invoke actual main-menu action21; original assertions unchanged; unique GCC .lto_priv suffixes resolved'
    a.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
if __name__=='__main__':main()
