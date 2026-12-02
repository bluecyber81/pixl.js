"""Actual linked quick-menu MUI/TLSF/input/render path; physical hardware is modeled."""
import argparse
import hashlib
import json
from pathlib import Path
import struct

from unicorn.arm_const import UC_ARM_REG_R1, UC_ARM_REG_R3
from check_chameleon_save_screen_elf import ModalModel


def verify(build, out):
    out.mkdir(parents=True,exist_ok=True)
    results=[]
    for language in (0,1):
        model=ModalModel(build/'pixljs.out',build/'pixljs.bin')
        def symbol(prefix):
            found=[name for name in model.symbols if name==prefix or name.startswith(prefix+'.')]
            assert found and len({model.symbols[n] for n in found})==1,(prefix,found)
            return found[0]
        scratch=model.symbols['__HeapBase']
        model.call('hal_spi_bus_init')
        for pin in (18,27):
            model.write32(scratch,pin);model.call('hal_spi_bus_attach',scratch)
        for name in ('mui_input_init','mui_anim_core_init','nrf_pwr_mgmt_input_activity','mui_u8g2_poll_dim'):
            model.hook(name,lambda:model.respond())
        ui=model.call('mui');model.call('mui_init',ui)
        defaults=bytes(model.cpu.mem_read(model.symbols['def_settings_data'],28))
        model.cpu.mem_write(model.symbols['m_settings_data'],defaults)
        model.call('setLanguage',language)
        owner=model.call('mui_mem_malloc',20);assert owner
        model.cpu.mem_write(owner,struct.pack('<5I',model.symbols['app_desktop_info'],0,0,0,0))
        model.call(symbol('app_desktop_on_run'),owner)
        desktop=model.u32(owner+8);assert desktop and model.u32(desktop+8)==0
        model.hook('mui_update',lambda:model.respond())
        launched=[]
        def launch():
            launched.append(model.cpu.reg_read(UC_ARM_REG_R1));model.respond()
        model.hook('mini_app_launcher_run',launch)
        rows=[]
        def text():
            pointer=model.cpu.reg_read(UC_ARM_REG_R3)
            value=bytearray()
            for n in range(192):
                byte=model.cpu.mem_read(pointer+n,1)[0]
                if not byte:break
                value.append(byte)
            assert len(value)<192
            rows.append(value.decode())
        model.hook('mui_canvas_draw_utf8',text)
        model.hook('mui_canvas_draw_utf8_clip',text)
        def draw(label):
            rows.clear();model.clear();model.call('mui_update_now',ui)
            pixels=b''.join(bytes.fromhex(t['hex']) for t in model.transfers if t['data'])
            assert len(pixels)==1024 and any(pixels)
            filename=f'{"de" if language==0 else "en"}_{label}.pbm'
            with (out/filename).open('w') as stream:
                stream.write('P1\n128 64\n')
                for y in range(64):
                    stream.write(' '.join(str((pixels[(y//8)*128+x]>>(y%8))&1) for x in range(128))+'\n')
            return dict(frame=filename,labels=list(rows),sha256=hashlib.sha256(pixels).hexdigest())
        def queue(key,events=(0,1,2)):
            for kind in events:model.call('mui_input_on_bsp_btn_event',key,kind)
        def tick():model.call('mui_tick',ui)
        frames=[draw('normal')]
        context=model.call('mui_input_context_current')
        queue(0,(0,3));tick()  # actual physical press then long LEFT
        quick=model.u32(desktop+8);assert quick
        assert model.call('mui_input_context_current')!=context
        assert struct.unpack('<H',model.cpu.mem_read(quick+4,2))[0]==0
        queue(0,(4,4,1));tick()  # held repeats and release retain the old context
        assert struct.unpack('<H',model.cpu.mem_read(quick+4,2))[0]==0 and not launched
        frames.append(draw('quick'))
        assert any('BLE' in value or 'Bluetooth' in value for value in frames[-1]['labels']),frames[-1]
        for _ in range(3):queue(2);tick()
        assert struct.unpack('<H',model.cpu.mem_read(quick+4,2))[0]==3
        frames.append(draw('back_focused'))
        assert any(('Zurück' if language==0 else 'Back') in value for value in frames[-1]['labels']),frames[-1]
        context=model.call('mui_input_context_current')
        queue(1);queue(1);tick() # one Back, next queued press must not launch main selection
        assert model.call('mui_input_context_current')!=context and not launched
        frames.append(draw('returned'))
        queue(0,(0,3));tick();queue(0,(1,));tick()
        assert model.u32(desktop+8)==quick
        # Reopening retains the bounded list and its last position. Move from
        # Back (3) through first (0) to BLE (1), then explicitly select it.
        queue(2);tick();queue(2);tick();queue(1);tick()
        assert launched==[6],launched
        model.call(symbol('app_desktop_on_kill'),owner)
        assert model.u32(owner+8)==0
        results.append(dict(language='de' if language==0 else 'en',frames=frames,
                            heldLeftFenced=True,queuedBackFenced=True,launchedIds=launched,
                            actualTlsfAndUi=True,ownerReleased=True))
    return dict(passed=True,binarySha256=hashlib.sha256((build/'pixljs.bin').read_bytes()).hexdigest(),
                languages=results,deviceAccess=False,
                scope='Actual linked launcher menu, input generation, MUI queue, TLSF, fonts and LCD transfers; hardware and target app launch modeled.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build',type=Path);parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args();result=verify(args.build,args.out)
    (args.out/'RESULTS.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('PASS linked App708 quick menu DE/EN, release fences, Back, target and actual heap lifecycle')
