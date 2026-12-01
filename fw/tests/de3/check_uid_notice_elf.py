"""Render and drive the linked LCD UID notice under total UI allocation failure.

Uses the actual compiled view input, MUI queue, modal fences, font, framebuffer
and ST7567 transfer path. App callbacks and hardware boundaries are modeled.
No physical LCD/NFC/device test is implied.
"""
import argparse,json,struct
from hashlib import sha256
from pathlib import Path
from unicorn.arm_const import UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3
from check_chameleon_save_screen_elf import ModalModel

def verify(directory,outdir):
    outdir.mkdir(parents=True,exist_ok=True)
    results=[]
    for kind in ('file','link'):
        model=ModalModel(directory/'pixljs.out',directory/'pixljs.bin')
        def symbol(prefix):
            hits=[(n,v) for n,v in model.symbols.items() if n==prefix or n.startswith(prefix+'.')]
            assert hits,prefix
            assert len({v for _,v in hits})==1,(prefix,hits)
            return hits[0][0]
        model.call('hal_spi_bus_init');scratch=model.symbols['__HeapBase']
        model.write32(scratch,18);model.call('hal_spi_bus_attach',scratch)
        model.write32(scratch,27);model.call('hal_spi_bus_attach',scratch)
        for name in ('mui_input_init','mui_anim_core_init','nrf_pwr_mgmt_input_activity','mui_u8g2_poll_dim'):
            model.hook(name,lambda:model.respond())
        ui=model.call('mui');model.call('mui_init',ui);framebuffer=ui+4
        # First 20 bytes from the concrete ARM32 header layout; zero-filled tail
        # leaves all callbacks/name buffers inactive. The error draw returns
        # before consuming those normal-view fields.
        owner=model.call('mui_mem_malloc',128);assert owner
        view,canvas,text_copy=(scratch+n for n in (64,96,128))
        draw='amiibo_detail_view_on_draw' if kind=='file' else 'amiibolink_view_on_draw'
        input_name='amiibo_detail_view_on_input' if kind=='file' else 'amiibolink_view_on_input'
        model.cpu.mem_write(owner,bytes(128))
        model.write32(owner,view)
        if kind=='file':model.write32(owner+4,model.call('ntag_emu_get_current_tag'))
        model.cpu.mem_write(view,struct.pack('<5I',owner,model.symbols[symbol(draw)]|1,model.symbols[symbol(input_name)]|1,0,0))
        notice=owner+12
        model.cpu.mem_write(canvas,struct.pack('<IBBBB',framebuffer,0,0,128,64))
        dispatcher=model.call('mui_view_dispatcher_create');assert dispatcher
        model.call('mui_view_dispatcher_add_view',dispatcher,0,view)
        model.call('mui_view_dispatcher_attach',dispatcher,3)
        model.call('mui_view_dispatcher_switch_to_view',dispatcher,0)
        # Suppress automatic redraw posts only. Explicit redraw below runs the
        # actual render+flush boundary, while real queued input still dispatches.
        model.hook('mui_update',lambda:model.respond())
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
        def short(key):
            for event in (0,1,2):model.call('mui_input_on_bsp_btn_event',key,event)
        for language,labels in enumerate((['UID nicht erneuert','Alte Figur bleibt','Mitte: erneut','Links: behalten'],['UID update failed','Previous tag kept','Center: retry','Left: keep tag'])):
            model.call('setLanguage',language)
            model.call(symbol('amiibo_uid_notice_show'),notice)
            short(1) # queued before the first error frame must not retry
            rows.clear();model.clear();model.call('mui_update_now',ui)
            pixels=b''.join(bytes.fromhex(t['hex']) for t in model.transfers if t['data'])
            assert [r[2] for r in rows]==labels,(kind,language,rows)
            assert [r[1] for r in rows]==[12,28,44,60]
            assert len(pixels)==1024 and any(pixels)
            widths=[]
            for x,y,label in rows:
                model.cpu.mem_write(text_copy,label.encode()+b'\0')
                width=model.call('mui_canvas_get_utf8_width',canvas,text_copy);assert x+width<=128
                widths.append(width)
                for letter in set(label):assert model.call('u8g2_font_get_glyph_data',framebuffer,ord(letter))
            model.call('mui_tick',ui)
            assert model.cpu.mem_read(notice+5,1)==b'\0','stale queued center reached retry'
            short(1);model.call('mui_tick',ui)
            assert model.cpu.mem_read(notice+5,1)==b'\x01'
            short(0);model.call('mui_tick',ui)
            assert model.cpu.mem_read(notice+4,2)==b'\0\0'
            assert not any(forbidden.values()),forbidden
            # Transfer bytes use eight vertical pages, matching the ST7567 RAM.
            filename=f'{kind}_{"de" if language==0 else "en"}.pbm'
            with (outdir/filename).open('w') as f:
                f.write('P1\n128 64\n')
                for y in range(64):f.write(' '.join(str((pixels[(y//8)*128+x]>>(y%8))&1) for x in range(128))+'\n')
            results.append({'view':kind,'language':'de' if language==0 else 'en','labels':labels,'widths':widths,'frameSha256':sha256(pixels).hexdigest(),'staleInputRejected':True,'freshRetryAccepted':True,'keepDismissed':True,'newHeapOrTimerCalls':dict(forbidden),'framebuffer':filename})
    return {'passed':True,'binarySha256':sha256((directory/'pixljs.bin').read_bytes()).hexdigest(),'frames':results,'deviceAccess':False,'scope':'Actual linked LCD views, MUI input/FIFO/modal fence/fonts and ST7567 frame data, allocation denied after setup; no physical LCD/NFC or app retry latency.'}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    r=verify(a.directory,a.out);(a.out/'RESULTS.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(json.dumps(r,ensure_ascii=False,indent=2))
