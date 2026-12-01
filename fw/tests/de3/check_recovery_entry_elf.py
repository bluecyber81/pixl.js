"""App705 actual linked Settings entry, MsgBox, MUI input fences, DE/EN and ST7567 frame.
Reset outcome is modeled (false); source-bound tests check entry/exit guards.
"""
import argparse, json, struct
from pathlib import Path
from hashlib import sha256
from unicorn.arm_const import UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3
from check_chameleon_save_screen_elf import ModalModel

def verify(directory,outdir):
    outdir.mkdir(parents=True,exist_ok=True);results=[]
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
        owner=model.call('mui_mem_malloc',256);assert owner
        model.cpu.mem_write(owner,bytes(256))
        listview=model.call('mui_list_view_create');box=model.call('mui_msg_box_create');dispatcher=model.call('mui_view_dispatcher_create')
        assert listview and box and dispatcher
        model.write32(owner,listview);model.write32(owner+8,box);model.write32(owner+12,dispatcher)
        # ARM layout from the production headers: five 12-byte string_t fields.
        model.write32(box+72,owner);model.write32(listview+28,owner)
        model.call('mui_view_dispatcher_add_view',dispatcher,0,model.u32(listview))
        model.call('mui_view_dispatcher_add_view',dispatcher,2,model.u32(box))
        model.call('mui_view_dispatcher_attach',dispatcher,0)
        model.call('mui_view_dispatcher_switch_to_view',dispatcher,0)
        model.call('mui_tick',ui)
        # Control draw timing explicitly; input/FIFO/frame-fence code is real.
        model.hook('mui_update',lambda:model.respond())
        item,canvas,text_copy=(scratch+n for n in (64,128,160))
        model.cpu.mem_write(item,bytes(32));model.write32(item+28,26)
        model.cpu.mem_write(canvas,struct.pack('<IBBBB',framebuffer,0,0,128,64))
        model.call('setLanguage',language)
        model.hook(symbol('settings_scene_main_reload'),lambda:model.respond())
        attempts=[]
        def reject():attempts.append('modeled reset failure');model.respond(0)
        model.hook(symbol('system_enter_read_only_recovery'),reject)
        forbidden={'settings_save':0,'system_reboot':0,'system_leave_read_only_recovery':0}
        for name in forbidden:
            def deny(name=name):forbidden[name]+=1;raise AssertionError('unexpected '+name)
            model.hook(symbol(name),deny)
        rows=[]
        def record_text():
            p=model.cpu.reg_read(UC_ARM_REG_R3);data=bytearray()
            for i in range(120):
                b=model.cpu.mem_read(p+i,1)[0]
                if not b:break
                data.append(b)
            assert len(data)<120
            rows.append((model.cpu.reg_read(UC_ARM_REG_R1),model.cpu.reg_read(UC_ARM_REG_R2),data.decode()))
        model.hook('mui_canvas_draw_utf8',record_text)
        def queue(key):
            for event in (0,1,2):model.call('mui_input_on_bsp_btn_event',key,event)
        def short(key):queue(key);model.call('mui_tick',ui)
        def open_entry():
            model.call(symbol('settings_scene_main_list_view_on_selected'),0,listview,item)
            assert model.cpu.mem_read(box+64,2)==b'\x02\x01'
        frames=[]
        def draw(kind):
            rows.clear();model.clear();model.call('mui_update_now',ui)
            pixels=b''.join(bytes.fromhex(t['hex']) for t in model.transfers if t['data'])
            assert len(pixels)==1024 and any(pixels)
            widths=[]
            for x,y,label in rows:
                model.cpu.mem_write(text_copy,label.encode()+b'\0')
                width=model.call('mui_canvas_get_utf8_width',canvas,text_copy)
                assert x+width<=128,(kind,label,x,width)
                widths.append(width)
                for letter in set(label):assert model.call('u8g2_font_get_glyph_data',framebuffer,ord(letter)),label
            filename=f'{"de" if language==0 else "en"}_{kind}.pbm'
            with (outdir/filename).open('w') as f:
                f.write('P1\n128 64\n')
                for y in range(64):f.write(' '.join(str((pixels[(y//8)*128+x]>>(y%8))&1) for x in range(128))+'\n')
            frames.append(dict(state=kind,labels=[x[2] for x in rows],widths=widths,framebuffer=filename,sha256=sha256(pixels).hexdigest()))
            return ''.join(x[2] for x in rows)
        open_entry()
        queue(0);queue(1);model.call('mui_tick',ui)
        assert not attempts and model.cpu.mem_read(box+64,1)==b'\x02'
        queue(0);queue(1);model.call('mui_input_on_bsp_btn_event',1,0)
        text=draw('cancel_default')
        assert ('Start ohne Speichern?' if language==0 else 'Restart without saving?') in text,text
        for event in (1,2):model.call('mui_input_on_bsp_btn_event',1,event)
        model.call('mui_tick',ui);assert not attempts and model.cpu.mem_read(box+64,1)==b'\x02', (attempts, bytes(model.cpu.mem_read(box+64,2)).hex())
        short(1);assert not attempts # fresh center chooses default Cancel
        open_entry();draw('reopened');short(0)
        assert model.cpu.mem_read(box+64,1)==b'\x00' and not attempts
        selected=draw('confirm_selected')
        assert frames[-1]['sha256']!=frames[0]['sha256']
        queue(1);queue(1);model.call('mui_tick',ui)
        assert len(attempts)==1 and model.cpu.mem_read(box+65,1)==b'\x01'
        short(1);assert len(attempts)==1 # new callback cannot accept pre-frame gesture
        draw('busy');short(1);assert len(attempts)==1
        open_entry();draw('retry_cancel_default');short(2)
        assert model.cpu.mem_read(box+64,1)==b'\x00'
        short(1);assert len(attempts)==2
        assert not any(forbidden.values())
        results.append(dict(language='de' if language==0 else 'en',frames=frames,defaultCancel=True,centerOnlyConfirmation=True,leftRightChoose=True,staleQueuedAndHeldInputRejected=True,failedAttemptRetry=True,forbiddenCalls=forbidden))
    return dict(passed=True,binarySha256=sha256((directory/'pixljs.bin').read_bytes()).hexdigest(),languages=results,deviceAccess=False,scope=__doc__)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory',type=Path);p.add_argument('--out',required=True,type=Path);a=p.parse_args();r=verify(a.directory,a.out);(a.out/'RESULTS.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS linked App705 Settings/MsgBox DE+EN, stale input, cancel, retry')
