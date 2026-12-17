import Link from "next/link";
import { Plus } from "lucide-react";
import {
  Banner,
  EmptyState,
  PageTitle,
  btnPill,
  btnPillGhost,
  btnRow,
  btnRowDanger,
  field,
  label,
  td,
  th,
} from "@/components/admin-ui";
import { ConfirmButton } from "@/components/confirm";
import { Drawer } from "@/components/drawer";
import { StatusBadge } from "@/components/status-badge";
import { db } from "@/lib/db";
import {
  createEmployee,
  resetEmployeePassword,
  toggleEmployeeActive,
  updateEmployee,
} from "./actions";

const PATH = "/admin/pegawai";

type Loc = { id: string; name: string };

function LocationChecks({
  locations,
  selected,
}: {
  locations: Loc[];
  selected?: Set<string>;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className={`${label} mb-2`}>
        Lokasi penugasan (minimal satu)
      </legend>
      {locations.map((l) => (
        <label
          key={l.id}
          className="border-border-strong has-[:checked]:bg-primary-soft flex cursor-pointer items-center gap-2.5 rounded-[14px] border-[1.5px] px-3.5 py-3 text-base font-bold"
        >
          <input
            type="checkbox"
            name="locationIds"
            value={l.id}
            defaultChecked={selected?.has(l.id)}
            className="accent-primary size-[22px]"
          />
          {l.name}
        </label>
      ))}
    </fieldset>
  );
}

function TextField({
  name,
  title,
  placeholder,
  defaultValue,
}: {
  name: string;
  title: string;
  placeholder: string;
  defaultValue?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className={label}>{title}</span>
      <input
        name={name}
        placeholder={placeholder}
        defaultValue={defaultValue}
        required
        className={field}
      />
    </label>
  );
}

function DrawerActions() {
  return (
    <div className="mt-auto flex gap-2.5 pt-4">
      <Link href={PATH} scroll={false} className={`${btnPillGhost} flex-1`}>
        Batal
      </Link>
      <button className={`${btnPill} flex-1`}>Simpan</button>
    </div>
  );
}

type Search = {
  ok?: string;
  error?: string;
  tambah?: string;
  ubah?: string;
  nip?: string;
  name?: string;
  position?: string;
  loc?: string | string[];
};

export default async function PegawaiPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const { ok, error } = sp;
  const prefillLoc = new Set(
    sp.loc === undefined ? [] : Array.isArray(sp.loc) ? sp.loc : [sp.loc],
  );
  const [users, locations] = await Promise.all([
    db.user.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: { locations: { include: { location: true } } },
    }),
    db.location.findMany({ orderBy: { name: "asc" } }),
  ]);

  // Panel tambah dibuka lewat ?tambah=1, dan dibuka ulang bila simpan gagal
  // (server mengembalikan isian lewat URL agar tidak perlu diketik ulang).
  const adding =
    locations.length > 0 &&
    (sp.tambah === "1" || (Boolean(error) && sp.nip !== undefined));
  const editing = sp.ubah ? users.find((u) => u.id === sp.ubah) : undefined;

  return (
    <>
      <PageTitle
        title="Pegawai"
        subtitle="Akun dibuat admin. Password awal sama dengan NIP dan wajib diganti saat login pertama."
        action={
          locations.length > 0 && (
            <Link href={`${PATH}?tambah=1`} scroll={false} className={btnPill}>
              <Plus className="size-5" aria-hidden />
              Tambah pegawai
            </Link>
          )
        }
      />
      <Banner ok={ok} error={adding ? undefined : error} />

      {locations.length === 0 && (
        <p className="bg-card mb-5 rounded-2xl border p-4 text-base">
          Tambahkan lokasi penugasan terlebih dahulu di menu{" "}
          <Link href="/admin/lokasi" className="font-bold underline">
            Lokasi
          </Link>
          .
        </p>
      )}

      <div className="bg-card overflow-x-auto rounded-3xl border">
        <table className="w-full">
          <thead className="bg-primary-soft">
            <tr>
              <th className={th}>NIP</th>
              <th className={th}>Nama</th>
              <th className={th}>Jabatan</th>
              <th className={th}>Lokasi</th>
              <th className={th}>Status</th>
              <th className={th}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className={`${td} tabular-nums`}>{u.nip}</td>
                <td className={`${td} font-medium`}>{u.name}</td>
                <td className={td}>{u.position}</td>
                <td className={td}>
                  {u.locations.map((l) => l.location.name).join(", ")}
                </td>
                <td className={td}>
                  <StatusBadge
                    tone={u.isActive ? "success" : "neutral"}
                    className="px-2.5 py-1"
                  >
                    {u.isActive ? "Aktif" : "Nonaktif"}
                  </StatusBadge>
                  {u.mustChangePassword && (
                    <span className="text-muted-foreground mt-0.5 block text-sm">
                      belum ganti password
                    </span>
                  )}
                </td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`${PATH}?ubah=${u.id}`}
                      scroll={false}
                      className={btnRow}
                    >
                      Ubah
                    </Link>
                    <form action={resetEmployeePassword}>
                      <input type="hidden" name="id" value={u.id} />
                      <ConfirmButton
                        className={btnRow}
                        destructive={false}
                        title="Reset password?"
                        message={`Password ${u.name} dikembalikan ke NIP dan wajib diganti saat login berikutnya.`}
                        confirmLabel="Ya, reset"
                      >
                        Reset password
                      </ConfirmButton>
                    </form>
                    <form action={toggleEmployeeActive}>
                      <input type="hidden" name="id" value={u.id} />
                      {u.isActive ? (
                        <ConfirmButton
                          className={btnRowDanger}
                          title="Nonaktifkan pegawai?"
                          message={`${u.name} tidak dapat login dan presensi lagi. Riwayat tetap tersimpan dan akun dapat diaktifkan kembali.`}
                          confirmLabel="Ya, nonaktifkan"
                        >
                          Nonaktifkan
                        </ConfirmButton>
                      ) : (
                        <button className={btnRow}>Aktifkan</button>
                      )}
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users.length === 0 && (
        <div className="mt-5">
          <EmptyState
            title="Belum ada pegawai"
            hint="Tekan Tambah pegawai di kanan atas. Password awal sama dengan NIP dan wajib diganti saat login pertama."
          />
        </div>
      )}

      {adding && (
        <Drawer title="Tambah pegawai" closeHref={PATH}>
          <form action={createEmployee} className="flex flex-1 flex-col gap-4">
            {error && <Banner error={error} />}
            <TextField
              name="nip"
              title="NIP (18 digit) atau ID non-PNS"
              placeholder="Contoh: 123456789012345678"
              defaultValue={sp.nip}
            />
            <TextField
              name="name"
              title="Nama lengkap"
              placeholder="Nama sesuai SK"
              defaultValue={sp.name}
            />
            <TextField
              name="position"
              title="Jabatan / Dusun"
              placeholder="Contoh: Ketua RT"
              defaultValue={sp.position}
            />
            <LocationChecks locations={locations} selected={prefillLoc} />
            <DrawerActions />
          </form>
        </Drawer>
      )}

      {editing && (
        <Drawer key={editing.id} title="Ubah pegawai" closeHref={PATH}>
          <form action={updateEmployee} className="flex flex-1 flex-col gap-4">
            <input type="hidden" name="id" value={editing.id} />
            <p className="text-muted-foreground text-base">
              NIP <span className="tabular-nums">{editing.nip}</span>
            </p>
            <TextField
              name="name"
              title="Nama lengkap"
              placeholder="Nama sesuai SK"
              defaultValue={editing.name}
            />
            <TextField
              name="position"
              title="Jabatan / Dusun"
              placeholder="Contoh: Ketua RT"
              defaultValue={editing.position}
            />
            <LocationChecks
              locations={locations}
              selected={new Set(editing.locations.map((l) => l.locationId))}
            />
            <DrawerActions />
          </form>
        </Drawer>
      )}
    </>
  );
}
