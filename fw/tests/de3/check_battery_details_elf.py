"""Actual linked App703 LCD battery snapshot, cache getter, fonts and input.

ADC-derived RAM samples and RTC are injected; actual production snapshot/draw
and ST7567 frame path run. No physical ADC/current/display observation.
"""
import argparse,json,struct
from hashlib import sha256
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from unicorn.arm_const import UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3
from check_chameleon_save_screen_elf import ModalModel
from check_stack_watermark_elf import tool


def verify(directory,outdir):
    outdir.mkdir(parents=True,exist_ok=True)
    elf,binary=directory/'pixljs.out',directory/'pixljs.bin'
    with TemporaryDirectory(prefix='battery-linked-bin-') as tmp:
        extracted=Path(tmp)/'binary';run([tool('objcopy'),'-O','binary',elf,extracted],check=True)
        assert extracted.read_bytes()==binary.read_bytes()
    results=[]
    for language in (0,1):
        model=ModalModel(elf,binary)
        def symbol(prefix):
            hits=[(n,v) for n,v in model.symbols.items() if n==prefix or n.startswith(prefix+'.')]
            assert hits,prefix
            assert len({v for _,v in hits})==1,(prefix,hits)
            return hits[0][0]
        def byte(name,value):model.cpu.mem_write(model.symbols[symbol(name)],bytes([value]))
        def half(name,value):model.cpu.mem_write(model.symbols[symbol(name)],struct.pack('<H',value))
        model.call('hal_spi_bus_init');scratch=model.symbols['__HeapBase']
        for pin in (18,27):model.write32(scratch,pin);model.call('hal_spi_bus_attach',scratch)
        for name in ('mui_input_init','mui_anim_core_init','nrf_pwr_mgmt_input_activity','mui_u8g2_poll_dim'):
            model.hook(name,lambda:model.respond())
        ui=model.call('mui');model.call('mui_init',ui);framebuffer=ui+4
        model.call('setLanguage',language)
        settings=model.call('settings_get_data')
        # Prefix of existing app_settings_t: p_view_dispatcher is fourth ARM32 pointer.
        owner=model.call('mui_mem_malloc',256);assert owner;model.cpu.mem_write(owner,bytes(256))
        dispatcher=model.call('mui_view_dispatcher_create');assert dispatcher;model.write32(owner+12,dispatcher)
        main_view=model.call('mui_view_create');assert main_view
        model.call('mui_view_dispatcher_add_view',dispatcher,0,main_view)
        model.call('mui_view_dispatcher_attach',dispatcher,3) # actual MUI_LAYER_FULLSCREEN
        selected_view=[]
        def added():
            if model.cpu.reg_read(UC_ARM_REG_R1)==4:selected_view.append(model.cpu.reg_read(UC_ARM_REG_R2))
        model.hook('mui_view_dispatcher_add_view',added)
        # LTO inlines the one-use open function into the actual main-menu
        # selected callback. Invoke that production path with the LCD battery
        # action25, not a copied open implementation. Only its item/user-data
        # boundary is injected (both ARM32 members are at byte28).
        list_boundary,item_boundary=scratch+512,scratch+560
        model.write32(list_boundary+28,owner);model.write32(item_boundary+28,25)
        model.call(symbol('settings_scene_main_list_view_on_selected'),0,list_boundary,item_boundary)
        assert selected_view and model.u32(selected_view[-1])==owner
        view=selected_view[-1]
        model.hook('mui_update',lambda:model.respond())
        forbidden={'mui_mem_malloc':0,'mui_mem_realloc':0,'app_timer_create':0,'app_timer_start':0,'nrfx_saadc_init':0,'nrfx_saadc_sample_convert':0,'settings_save':0}
        for name in list(forbidden):
            matches=[n for n in model.symbols if n==name or n.startswith(name+'.')]
            if not matches:del forbidden[name];continue
            def deny(name=name):forbidden[name]+=1;model.respond(0 if name.startswith('mui_') else 4)
            model.hook(symbol(name),deny)
        rows=[];font=[0]
        model.hook('mui_canvas_set_font',lambda:font.__setitem__(0,model.cpu.reg_read(UC_ARM_REG_R1)))
        def record_text():
            canvas_ptr=model.cpu.reg_read(UC_ARM_REG_R0)
            assert model.cpu.mem_read(canvas_ptr+4,4)==bytes((0,0,128,64)), 'Settings must use actual full-screen canvas'
            ptr=model.cpu.reg_read(UC_ARM_REG_R3);data=bytearray()
            for i in range(96):
                b=model.cpu.mem_read(ptr+i,1)[0]
                if not b:break
                data.append(b)
            assert len(data)<96
            rows.append((font[0],model.cpu.reg_read(UC_ARM_REG_R1),model.cpu.reg_read(UC_ARM_REG_R2),data.decode()))
        model.hook('mui_canvas_draw_utf8',record_text)
        canvas,text_copy,event=(scratch+n for n in (256,320,416))
        model.cpu.mem_write(canvas,struct.pack('<IBBBB',framebuffer,0,0,128,64))
        frames=[]
        for state in ('valid','invalid','delayed','vdd'):
            lipo=state!='vdd';valid=state!='invalid'
            model.cpu.mem_write(settings+6,bytes([lipo]));byte('sample_lipo',lipo);byte('sample_valid',valid)
            half('voltage_mv',2700 if not lipo else 4012);half('last_raw_mv',2696 if not lipo else 4020)
            model.cpu.mem_write(model.symbols[symbol('chrg')],b'\0' if state=='delayed' else b'\x01')
            model.write32(model.symbols[symbol('sample_tick')],0x00ffffff-4095)
            model.rtc=0 if state!='delayed' else 50000
            rows.clear();model.clear()
            low,top=model.symbols['__StackLimit'],model.symbols['__StackTop']
            pattern=bytes(((i * 13 + 0x75) & 255) for i in range(top-low))
            model.cpu.mem_write(low,pattern)
            model.call('mui_update_now',ui)
            stack=bytes(model.cpu.mem_read(low,top-low))
            first_written=next((i for i,(before,after) in enumerate(zip(pattern,stack)) if before!=after),top-low)
            observed_stack_use=top-low-first_written
            pixels=b''.join(bytes.fromhex(t['hex']) for t in model.transfers if t['data'])
            assert len(rows)==6 and [r[2] for r in rows]==[10,21,31,41,51,62],rows
            labels=[r[3] for r in rows]
            assert labels[0]==('Akku-Momentbild' if language==0 else 'Battery snapshot')
            age=labels[3]
            assert age.endswith('--') if state in ('invalid','delayed') else age.endswith('250 ms'),age
            assert labels[1].endswith('--') if not valid else labels[1].endswith(('2700 mV' if not lipo else '4012 mV'))
            assert labels[2].endswith('--') if not valid else labels[2].endswith(('2696 mV' if not lipo else '4020 mV'))
            assert labels[4]==('VDD / '+('Laden' if language==0 else 'Charge')+': n/a') if not lipo else labels[4].startswith('LiPo / ')
            assert len(pixels)==1024 and any(pixels)
            widths=[]
            for face,x,y,label in rows:
                model.call('mui_canvas_set_font',canvas,face)
                model.cpu.mem_write(text_copy,label.encode()+b'\0')
                width=model.call('mui_canvas_get_utf8_width',canvas,text_copy);assert x+width<=128,(label,width)
                widths.append(width)
                for letter in set(label):assert model.call('u8g2_font_get_glyph_data',framebuffer,ord(letter)),label
            filename=f'{"de" if language==0 else "en"}_{state}.pbm'
            with (outdir/filename).open('w') as f:
                f.write('P1\n128 64\n')
                for y in range(64):f.write(' '.join(str((pixels[(y//8)*128+x]>>(y%8))&1) for x in range(128))+'\n')
            frames.append({'state':state,'labels':labels,'widths':widths,'framebuffer':filename,'sha256':sha256(pixels).hexdigest(),'observedStackBytesFromRedrawEntry':observed_stack_use})
        # Actual callback: center redraw keeps view; long left does not act;
        # left short returns to existing Settings main without settings save.
        switches=[]
        def switch():switches.append(model.cpu.reg_read(UC_ARM_REG_R1))
        model.hook('mui_view_dispatcher_switch_to_view',switch)
        for key,kind in ((1,2),(0,3),(99,2)):
            model.cpu.mem_write(event,bytes([key,kind]));model.call(symbol('settings_battery_input'),view,event)
        assert not switches
        model.cpu.mem_write(event,b'\0\x02');model.call(symbol('settings_battery_input'),view,event)
        assert switches==[0]
        assert not any(forbidden.values()),forbidden
        results.append({'language':'de' if language==0 else 'en','frames':frames,'centerRetainsView':True,'leftShortReturnsWithoutSave':True,'forbiddenCalls':dict(forbidden)})
    return {'passed':True,'binarySha256':sha256(binary.read_bytes()).hexdigest(),'elfSha256':sha256(elf.read_bytes()).hexdigest(),'elfMatchesBin':True,'languages':results,'deviceAccess':False,'stackScope':'Painted guest stack over one synchronous mui_update_now; modeled peripheral/critical boundaries, no overlapping IRQ/FPU/S112. Not a global bound.','scope':'Actual linked LCD cache getter/draw/open/input, critical-region SDK boundaries and ST7567 frame data. ADC sample RAM and RTC input modeled; no physical battery/LCD timing or current measurement.'}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--negative',action='store_true');a=p.parse_args()
    r=verify(a.directory,a.out)
    if a.negative:
        class WrongLayerModel(ModalModel):
            def call(self,name,*args):
                if name=='mui_view_dispatcher_attach' and args[1]==3:args=(args[0],0)
                return super().call(name,*args)
        saved=ModalModel;ModalModel=WrongLayerModel
        try:
            verify(a.directory,a.out/'wrong_layer_negative')
            raise AssertionError('wrong-layer control was accepted')
        except AssertionError as error:
            assert 'Settings must use actual full-screen canvas' in str(error),str(error)
            r['negativeControl']={'passed':True,'injected':'desktop layer instead of full-screen Settings','rejected':str(error)}
        finally:ModalModel=saved
    (a.out/'RESULTS.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(json.dumps(r,ensure_ascii=False,indent=2))
