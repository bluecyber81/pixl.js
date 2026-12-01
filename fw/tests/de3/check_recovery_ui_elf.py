"""Actual linked Recovery view: visible confirmation, queue fences and DE/EN.

Hardware and exit-SVC boundaries modeled; real MUI input queue, fonts and
ST7567 frame path run. This is a new App702 check, not a physical LCD test.
"""
import argparse,json,struct
from hashlib import sha256
from pathlib import Path
from unicorn.arm_const import UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3
from check_chameleon_save_screen_elf import ModalModel

def verify(directory,outdir):
    outdir.mkdir(parents=True,exist_ok=True)
    results=[]
    for language in (0,1):
        model=ModalModel(directory/'pixljs.out',directory/'pixljs.bin')
        def symbol(prefix):
            hits=[(n,v) for n,v in model.symbols.items() if n==prefix or n.startswith(prefix+'.')]
            assert hits,prefix
            assert len({v for _,v in hits})==1,(prefix,hits)
            return hits[0][0]
        model.call('hal_spi_bus_init');scratch=model.symbols['__HeapBase']
        for pin in (18,27):model.write32(scratch,pin);model.call('hal_spi_bus_attach',scratch)
        for name in ('mui_input_init','mui_anim_core_init','nrf_pwr_mgmt_input_activity','mui_u8g2_poll_dim'):
            model.hook(name,lambda:model.respond())
        ui=model.call('mui');model.call('mui_init',ui);framebuffer=ui+4
        model.hook(symbol('vfs_packed_read_only'),lambda:model.respond(1))
        # LTO may inline the trivial accessor into the concrete views.
        model.cpu.mem_write(model.symbols[symbol('read_only_recovery')],b'\x01')
        model.hook(symbol('vfs_packed_recovery_required'),lambda:model.respond(1))
        model.hook(symbol('ble_link_state_get'),lambda:model.respond(2))
        owner=model.call('mui_mem_malloc',64);assert owner
        view,canvas,text_copy=(scratch+n for n in (64,96,128))
        model.cpu.mem_write(owner,bytes(64));model.write32(owner,view)
        model.write32(owner+4,model.symbols[symbol('ble_scene_connect_status_view_event_cb')]|1)
        model.cpu.mem_write(view,struct.pack('<5I',owner,model.symbols[symbol('ble_status_view_on_draw')]|1,model.symbols[symbol('ble_status_view_on_input')]|1,0,0))
        model.cpu.mem_write(canvas,struct.pack('<IBBBB',framebuffer,0,13,128,51))
        dispatcher=model.call('mui_view_dispatcher_create');assert dispatcher
        model.call('mui_view_dispatcher_add_view',dispatcher,0,view)
        model.call('mui_view_dispatcher_attach',dispatcher,1) # actual BLE WINDOW layer
        model.call('mui_view_dispatcher_switch_to_view',dispatcher,0)
        model.hook('mui_update',lambda:model.respond())
        exit_attempts=[]
        def reject_exit():exit_attempts.append('modeled busy or failed SVC');model.respond(0)
        model.hook(symbol('system_leave_read_only_recovery'),reject_exit)
        forbidden={'mui_mem_malloc':0,'mui_mem_realloc':0,'app_timer_create':0,'app_timer_start':0}
        for name in forbidden:
            if name in model.symbols:
                def deny(name=name):forbidden[name]+=1;model.respond(0 if name.startswith('mui_') else 4)
                model.hook(name,deny)
        rows=[]
        def record_text():
            ptr=model.cpu.reg_read(UC_ARM_REG_R3);data=bytearray()
            for i in range(96):
                b=model.cpu.mem_read(ptr+i,1)[0]
                if not b:break
                data.append(b)
            assert len(data)<96
            rows.append((model.cpu.reg_read(UC_ARM_REG_R1),model.cpu.reg_read(UC_ARM_REG_R2),data.decode()))
        model.hook('mui_canvas_draw_utf8',record_text)
        model.call('setLanguage',language)
        frames=[]
        def draw(kind):
            rows.clear();model.clear();model.call('mui_update_now',ui)
            pixels=b''.join(bytes.fromhex(t['hex']) for t in model.transfers if t['data'])
            assert len(rows)==4 and [r[1] for r in rows]==[12,24,36,48],rows
            assert len(pixels)==1024 and any(pixels)
            widths=[]
            for x,y,label in rows:
                model.cpu.mem_write(text_copy,label.encode()+b'\0')
                width=model.call('mui_canvas_get_utf8_width',canvas,text_copy);assert x+width<=128,(label,width)
                widths.append(width)
                for letter in set(label):assert model.call('u8g2_font_get_glyph_data',framebuffer,ord(letter)),label
            filename=f'{"de" if language==0 else "en"}_{kind}.pbm'
            with (outdir/filename).open('w') as f:
                f.write('P1\n128 64\n')
                for y in range(64):f.write(' '.join(str((pixels[(y//8)*128+x]>>(y%8))&1) for x in range(128))+'\n')
            frames.append({'state':kind,'labels':[r[2] for r in rows],'widths':widths,'framebuffer':filename,'sha256':sha256(pixels).hexdigest()})
        def queue(key,long=False):
            for event in ((0,3,1) if long else (0,1,2)):model.call('mui_input_on_bsp_btn_event',key,event)
        draw('status')
        # Both gestures are already queued when the first opens confirmation.
        queue(0,True);queue(1);model.call('mui_tick',ui)
        assert model.cpu.mem_read(owner+28,1)==b'\x02' and not exit_attempts
        # A new center gesture before the confirm frame is also rejected.
        queue(1);model.call('mui_tick',ui);assert not exit_attempts
        # Queue a complete gesture and begin another before the actual flush;
        # both must be fenced even though ready becomes true during drawing.
        queue(1);model.call('mui_input_on_bsp_btn_event',1,0)
        draw('confirm')
        for event in (1,2):model.call('mui_input_on_bsp_btn_event',1,event)
        model.call('mui_tick',ui);assert not exit_attempts
        assert model.cpu.mem_read(owner+30,1)==b'\x01'
        queue(1);model.call('mui_tick',ui)
        assert len(exit_attempts)==1 and model.cpu.mem_read(owner+28,1)==b'\x03'
        queue(1);model.call('mui_tick',ui);assert len(exit_attempts)==1
        draw('busy')
        # Keep recovery, with another already queued center unable to affect BLE.
        queue(0);queue(1);model.call('mui_tick',ui)
        assert model.cpu.mem_read(owner+28,1)==b'\0' and len(exit_attempts)==1
        assert not any(forbidden.values()),forbidden
        results.append({'language':'de' if language==0 else 'en','frames':frames,'queuedConfirmRejected':True,'preFrameConfirmRejected':True,'freshConfirmAccepted':True,'failedExitRequiresNewFrame':True,'cancelFenced':True,'newHeapOrTimerCalls':dict(forbidden)})
    return {'passed':True,'binarySha256':sha256((directory/'pixljs.bin').read_bytes()).hexdigest(),'languages':results,'deviceAccess':False,'scope':'Actual linked recovery view, scene event, MUI queue, fonts and ST7567 frame; exit function modeled false, positive exit/sysreset separately source-bound.'}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    r=verify(a.directory,a.out);(a.out/'RESULTS.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(json.dumps(r,ensure_ascii=False,indent=2))
