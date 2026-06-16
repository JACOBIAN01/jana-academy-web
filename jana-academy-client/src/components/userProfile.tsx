// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function UserProfile({ user }:any) {
  return (
    <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-2 shadow-sm border border-gray-200">
      <img
        src={user?.photoURL || user?.reloadUserInfo?.photoUrl}
        alt={user.reloadUserInfo.photoUrl}
        className="w-10 h-10 rounded-full"
      />

      <div>
        <h3 className="text-sm font-semibold text-gray-900">
          {user.displayName}
        </h3>

      </div>
    </div>
  );
}